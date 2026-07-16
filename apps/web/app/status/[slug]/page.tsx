import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma, type MonitorStatus } from "@api-monitor/db";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";

const dotColor: Record<MonitorStatus, string> = {
  UP: "bg-green-500",
  DOWN: "bg-red-500",
  PAUSED: "bg-neutral-400",
  PENDING: "bg-amber-400",
};

const statusLabel: Record<MonitorStatus, string> = {
  UP: "Operasional",
  DOWN: "Bermasalah",
  PAUSED: "Dijeda",
  PENDING: "Menunggu",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const user = await prisma.user.findUnique({ where: { slug }, select: { name: true } });
  return { title: user ? `Status — ${user.name}` : "Status" };
}

export default async function PublicStatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const user = await prisma.user.findUnique({
    where: { slug },
    select: { id: true, name: true },
  });
  if (!user) notFound();

  const monitors = await prisma.monitor.findMany({
    where: { userId: user.id, isPublic: true, archivedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, status: true },
  });

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const withUptime = await Promise.all(
    monitors.map(async (m) => {
      const [total, up] = await Promise.all([
        prisma.check.count({ where: { monitorId: m.id, checkedAt: { gte: since } } }),
        prisma.check.count({ where: { monitorId: m.id, ok: true, checkedAt: { gte: since } } }),
      ]);
      return { ...m, uptime: total ? (up / total) * 100 : null };
    }),
  );

  const anyDown = monitors.some((m) => m.status === "DOWN");
  const allOk = monitors.length > 0 && !anyDown;

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <FadeIn>
        <h1 className="text-xl font-bold tracking-tight">{user.name}</h1>
        <p className="mb-8 text-sm text-neutral-500">Status Layanan</p>

        {/* Banner keseluruhan */}
        <div
          className={`mb-8 flex items-center gap-2.5 rounded-2xl border p-4 text-sm font-medium ${
            allOk
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300"
              : anyDown
                ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300"
                : "border-neutral-200 bg-neutral-50 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-300"
          }`}
        >
          {monitors.length > 0 && (
            <span className="relative flex h-2.5 w-2.5">
              {allOk && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${allOk ? "bg-emerald-500" : anyDown ? "bg-red-500" : "bg-neutral-400"}`}
              />
            </span>
          )}
          {monitors.length === 0
            ? "Belum ada layanan yang ditampilkan."
            : allOk
              ? "Semua sistem normal"
              : `${monitors.filter((m) => m.status === "DOWN").length} layanan sedang bermasalah`}
        </div>
      </FadeIn>

      <Stagger className="flex flex-col gap-2.5">
        {withUptime.map((m) => (
          <StaggerItem
            key={m.id}
            className="card flex items-center justify-between gap-4 p-4"
          >
            <div className="flex items-center gap-3">
              <span className={`inline-block h-2.5 w-2.5 rounded-full ${dotColor[m.status]}`} />
              <span className="font-medium">{m.name}</span>
            </div>
            <div className="text-right">
              <div className="text-sm">{statusLabel[m.status]}</div>
              {m.uptime != null && (
                <div className="text-xs text-neutral-400 tabular-nums">
                  {m.uptime.toFixed(2)}% uptime (24j)
                </div>
              )}
            </div>
          </StaggerItem>
        ))}
      </Stagger>

      <p className="mt-10 text-center text-xs text-neutral-400">Powered by API Monitor</p>
    </main>
  );
}
