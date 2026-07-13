import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, ChannelType } from "@api-monitor/db";
import { getSession } from "@/lib/session";

const createSchema = z.object({
  type: z.nativeEnum(ChannelType).default(ChannelType.TELEGRAM),
  target: z.string().trim().min(1, "Target wajib diisi"),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const channels = await prisma.notificationChannel.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(channels);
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

  const channel = await prisma.notificationChannel.create({
    data: { ...parsed.data, userId: session.user.id },
  });
  return NextResponse.json(channel, { status: 201 });
}
