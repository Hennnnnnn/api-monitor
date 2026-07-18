import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, MonitorMethod } from "@api-monitor/db";
import { getSession } from "@/lib/session";
import { getPlanState } from "@/lib/plan";

const createSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  url: z.string().url("URL tidak valid"),
  method: z.nativeEnum(MonitorMethod).default(MonitorMethod.GET),
  intervalSec: z.coerce.number().int().min(30).max(86400).default(300),
  expectedStatus: z.coerce.number().int().min(100).max(599).default(200),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const monitors = await prisma.monitor.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(monitors);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  // Enforcement paket: batas jumlah monitor & interval minimum.
  const { tier, limits } = await getPlanState(session.user.id);
  const count = await prisma.monitor.count({
    where: { userId: session.user.id, url: { not: null }, archivedAt: null },
  });
  if (count >= limits.maxMonitors) {
    return NextResponse.json(
      {
        error: `Paket ${tier} maksimal ${limits.maxMonitors} monitor. Upgrade ke Pro untuk lebih banyak.`,
      },
      { status: 403 },
    );
  }
  if (parsed.data.intervalSec < limits.minIntervalSec) {
    return NextResponse.json(
      {
        error: `Interval minimal ${limits.minIntervalSec} detik untuk paket ${tier}.`,
      },
      { status: 403 },
    );
  }

  const monitor = await prisma.monitor.create({
    data: { ...parsed.data, userId: session.user.id },
  });
  return NextResponse.json(monitor, { status: 201 });
}
