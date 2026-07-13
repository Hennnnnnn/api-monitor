import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, MonitorMethod } from "@api-monitor/db";
import { getCurrentUser } from "@/lib/auth";

const createSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  url: z.string().url("URL tidak valid"),
  method: z.nativeEnum(MonitorMethod).default(MonitorMethod.GET),
  intervalSec: z.coerce.number().int().min(30).max(86400).default(300),
  expectedStatus: z.coerce.number().int().min(100).max(599).default(200),
});

export async function GET() {
  const user = await getCurrentUser();
  const monitors = await prisma.monitor.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(monitors);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const body = await req.json().catch(() => null);

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const monitor = await prisma.monitor.create({
    data: { ...parsed.data, userId: user.id },
  });
  return NextResponse.json(monitor, { status: 201 });
}
