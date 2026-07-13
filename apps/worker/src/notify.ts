import { prisma, type Monitor } from "@api-monitor/db";

const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

async function sendTelegram(chatId: string, text: string): Promise<void> {
  if (!TELEGRAM_TOKEN) return;
  const res = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    },
  );
  if (!res.ok) {
    console.error(`[notify] Telegram gagal (${res.status}):`, await res.text());
  }
}

type Event = "down" | "recovered";

/**
 * Kirim notifikasi ke semua channel Telegram milik pemilik monitor.
 * Kalau TELEGRAM_BOT_TOKEN kosong / user belum punya channel, cukup log ke console.
 */
export async function notify(
  monitor: Monitor,
  event: Event,
  detail: string,
): Promise<void> {
  const emoji = event === "down" ? "🔴" : "🟢";
  const title = event === "down" ? "DOWN" : "PULIH";
  const message = `${emoji} <b>${monitor.name}</b> — ${title}\n${monitor.url}\n${detail}`;

  console.log(`[notify] ${title}: ${monitor.name} — ${detail}`);

  const channels = await prisma.notificationChannel.findMany({
    where: { userId: monitor.userId, type: "TELEGRAM" },
  });

  await Promise.all(channels.map((c) => sendTelegram(c.target, message)));
}
