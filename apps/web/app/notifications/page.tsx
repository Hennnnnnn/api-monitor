import Link from "next/link";
import { prisma } from "@api-monitor/db";
import { requireUser } from "@/lib/session";
import { ChannelsManager } from "./channels-manager";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser();

  const channels = await prisma.notificationChannel.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const telegramConfigured = !!process.env.TELEGRAM_BOT_TOKEN;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <Link
          href="/dashboard"
          className="text-sm text-neutral-500 hover:underline"
        >
          ← Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Notifikasi</h1>
        <p className="text-sm text-neutral-500">
          Tujuan alert saat monitor down atau pulih.
        </p>
      </header>

      <ChannelsManager
        initialChannels={channels.map((c) => ({
          id: c.id,
          type: c.type,
          target: c.target,
        }))}
        telegramConfigured={telegramConfigured}
      />
    </main>
  );
}
