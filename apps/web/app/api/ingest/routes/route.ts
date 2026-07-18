import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, MonitorMethod, MonitorSource } from "@api-monitor/db";
import { hashApiKey } from "@/lib/apikey";

// Ingest daftar route dari SDK. Dipanggil package (@api-monitor/express dkk),
// BUKAN browser. Auth pakai Bearer apiKey project (bukan session cookie).
//
// Aturan Q4:
//  - dedup key (projectId, method, path); kirim ulang = upsert, bukan duplikat
//  - route hilang dari payload -> archivedAt (soft, reversible), BUKAN delete
//  - upsert JANGAN timpa setting user (paused, sampleUrl, url, config)
//  - route baru masuk sebagai DISCOVERED + PAUSED (belum di-ping sampai di-approve)

const routeSchema = z.object({
  method: z.nativeEnum(MonitorMethod),
  path: z.string().min(1).max(2048),
});

const bodySchema = z.object({
  baseUrl: z.string().url().optional(),
  sdkVersion: z.string().max(32).optional(),
  routes: z.array(routeSchema).max(1000),
});

// Throttle sederhana per-project: tolak kalau ingest terakhir < WINDOW lalu.
// In-memory, cukup buat redam restart-loop. Tunable; pindah ke Redis kalau multi-instance.
const THROTTLE_MS = 6000; // ~10 ingest/menit
const lastIngestAt = new Map<string, number>();

function extractBearer(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (h?.startsWith("Bearer ")) return h.slice(7).trim();
  return null;
}

// "*" = wildcard 1 segment. Cocokkan path against comma-separated pattern list.
function matchesAutoApprove(path: string, patterns: string | null): boolean {
  if (!patterns) return false;
  return patterns
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .some((pattern) => {
      const regex = new RegExp(
        "^" + pattern.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*") + "$",
      );
      return regex.test(path);
    });
}

export async function POST(req: Request) {
  const apiKey = extractBearer(req);
  if (!apiKey) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  const env = await prisma.environment.findUnique({
    where: { apiKeyHash: hashApiKey(apiKey) },
    include: { project: true },
  });
  if (!env) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const project = env.project;

  // Throttle per-project (pakai monotonic-ish check; Date.now cukup di server runtime).
  const now = Date.now();
  const last = lastIngestAt.get(project.id);
  if (last && now - last < THROTTLE_MS) {
    return NextResponse.json(
      { error: "Too many ingests, slow down" },
      { status: 429 },
    );
  }
  lastIngestAt.set(project.id, now);

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { baseUrl, routes } = parsed.data;
  const seenAt = new Date();

  // Normalisasi + dedup dalam payload sendiri (jaga-jaga SDK kirim duplikat).
  const incoming = new Map<string, { method: MonitorMethod; path: string }>();
  for (const r of routes) {
    incoming.set(`${r.method} ${r.path}`, r);
  }

  const existing = await prisma.monitor.findMany({
    where: { environmentId: env.id, source: MonitorSource.DISCOVERED },
    select: { id: true, method: true, path: true },
  });
  const existingByKey = new Map(
    existing.map((m) => [`${m.method} ${m.path}`, m]),
  );

  // Auto-approve: route baru yang match pattern & TIDAK berparam langsung aktif.
  // Route berparam (":id") selalu manual -- gak aman nebak sample value-nya.
  const effectiveBaseUrl = baseUrl ?? env.baseUrl;

  // Upsert route yang masuk. Route baru -> create PAUSED (kecuali auto-approve).
  // Route lama -> cuma sentuh lastSeenAt + un-archive (JANGAN timpa setting user).
  for (const [key, r] of incoming) {
    const found = existingByKey.get(key);
    if (found) {
      await prisma.monitor.update({
        where: { id: found.id },
        data: { lastSeenAt: seenAt, archivedAt: null },
      });
    } else {
      const hasParam = r.path.includes(":");
      const autoApprove =
        !hasParam && effectiveBaseUrl && matchesAutoApprove(r.path, project.autoApprovePatterns);
      const url = autoApprove ? effectiveBaseUrl.replace(/\/$/, "") + r.path : null;

      await prisma.monitor.create({
        data: {
          userId: project.userId,
          environmentId: env.id,
          source: MonitorSource.DISCOVERED,
          name: `${r.method} ${r.path}`,
          path: r.path,
          method: r.method,
          url,
          paused: !autoApprove,
          lastSeenAt: seenAt,
        },
      });
    }
  }

  // Route yang ada di DB tapi TIDAK di payload -> archive (soft, reversible).
  const archived: string[] = [];
  for (const [key, m] of existingByKey) {
    if (!incoming.has(key)) archived.push(m.id);
  }
  if (archived.length > 0) {
    await prisma.monitor.updateMany({
      where: { id: { in: archived }, archivedAt: null },
      data: { archivedAt: seenAt },
    });
  }

  // Simpan baseUrl (kalau dikirim) + tandai environment aktif.
  const envUpdate: Record<string, unknown> = { lastSeenAt: seenAt };
  if (baseUrl) envUpdate.baseUrl = baseUrl;
  await prisma.environment.update({
    where: { id: env.id },
    data: envUpdate,
  });

  return NextResponse.json({
    ok: true,
    discovered: incoming.size,
    archived: archived.length,
  });
}
