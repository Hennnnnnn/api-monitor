import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";

const patchSchema = z.object({
  isPublic: z.boolean().optional(),
  paused: z.boolean().optional(),
  // Approve route discovered: isi url konkret yang aman di-ping (+ simpan sampleUrl).
  url: z.string().url("URL tidak valid").optional(),
  sampleUrl: z.string().url().optional(),
  expectedStatus: z.number().int().min(100).max(599).optional(),
  timeoutMs: z.number().int().min(1000).max(60000).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const data: {
    isPublic?: boolean;
    paused?: boolean;
    status?: "PAUSED" | "PENDING";
    url?: string;
    sampleUrl?: string;
    expectedStatus?: number;
    timeoutMs?: number;
  } = {};
  if (parsed.data.isPublic !== undefined) data.isPublic = parsed.data.isPublic;
  if (parsed.data.url !== undefined) data.url = parsed.data.url;
  if (parsed.data.sampleUrl !== undefined) data.sampleUrl = parsed.data.sampleUrl;
  if (parsed.data.expectedStatus !== undefined) data.expectedStatus = parsed.data.expectedStatus;
  if (parsed.data.timeoutMs !== undefined) data.timeoutMs = parsed.data.timeoutMs;
  if (parsed.data.paused !== undefined) {
    data.paused = parsed.data.paused;
    // pause -> status PAUSED; resume -> PENDING biar worker cek ulang.
    data.status = parsed.data.paused ? "PAUSED" : "PENDING";
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Tak ada perubahan." }, { status: 400 });
  }

  // Jangan biarkan unpause monitor discovered tanpa url (worker skip -> membingungkan).
  if (parsed.data.paused === false) {
    const m = await prisma.monitor.findFirst({
      where: { id, userId: session.user.id },
      select: { url: true },
    });
    const willHaveUrl = data.url ?? m?.url;
    if (!willHaveUrl) {
      return NextResponse.json(
        { error: "Isi URL ping dulu sebelum mengaktifkan monitor ini." },
        { status: 400 },
      );
    }
  }

  const result = await prisma.monitor.updateMany({
    where: { id, userId: session.user.id },
    data,
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  // checks & incidents ikut terhapus (onDelete: Cascade di schema).
  const result = await prisma.monitor.deleteMany({
    where: { id, userId: session.user.id },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
