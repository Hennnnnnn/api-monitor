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
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-10">
        <Link
          href="/dashboard"
          className="group inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-all hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          <svg className="h-4 w-4 transition-transform group-hover:-translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Kembali ke Dashboard
        </Link>
        <div className="mt-6 flex items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 dark:from-emerald-950 dark:to-emerald-900 dark:text-emerald-400">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Notifikasi</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Kelola channel notifikasi untuk alert saat monitor down atau pulih
            </p>
          </div>
        </div>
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
