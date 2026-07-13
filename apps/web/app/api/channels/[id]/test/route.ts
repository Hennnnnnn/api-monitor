import { NextResponse } from "next/server";
import { prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";
import { sendTelegram } from "@/lib/telegram";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const channel = await prisma.notificationChannel.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!channel) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (channel.type !== "TELEGRAM") {
    return NextResponse.json(
      { error: "Tes baru didukung untuk channel Telegram." },
      { status: 400 },
    );
  }

  const result = await sendTelegram(
    channel.target,
    "✅ <b>API Monitor</b> — channel ini siap menerima alert!",
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
