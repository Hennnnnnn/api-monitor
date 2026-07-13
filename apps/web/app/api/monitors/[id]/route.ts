import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";

const patchSchema = z.object({
  isPublic: z.boolean().optional(),
  paused: z.boolean().optional(),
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
  } = {};
  if (parsed.data.isPublic !== undefined) data.isPublic = parsed.data.isPublic;
  if (parsed.data.paused !== undefined) {
    data.paused = parsed.data.paused;
    // pause -> status PAUSED; resume -> PENDING biar worker cek ulang.
    data.status = parsed.data.paused ? "PAUSED" : "PENDING";
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Tak ada perubahan." }, { status: 400 });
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
