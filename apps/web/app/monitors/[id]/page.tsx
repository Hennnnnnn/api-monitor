import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@api-monitor/db";
import { requireUser } from "@/lib/session";
import { StatusBadge } from "@/components/status-badge";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion";
import { ResponseChart, TimingBreakdown, UptimeBar, type CheckPoint } from "./charts";
import { MonitorActions } from "./monitor-actions";

export const dynamic = "force-dynamic";

function pct(up: number, total: number): string {
  if (total === 0) return "—";
  return `${((up / total) * 100).toFixed(2)}%`;
}

function fmtDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} dtk`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} mnt`;
  const h = Math.floor(m / 60);
  return `${h}j ${m % 60}m`;
}

export default async function MonitorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const monitor = await prisma.monitor.findFirst({
    where: { id, userId: user.id },
  });
  if (!monitor) notFound();

  const now = Date.now();
  const since24 = new Date(now - 24 * 60 * 60 * 1000);
  const since7d = new Date(now - 7 * 24 * 60 * 60 * 1000);

  const [
    recentChecks,
    total24,
    up24,
    avg24,
    total7,
    up7,
    incidents,
  ] = await Promise.all([
    prisma.check.findMany({
      where: { monitorId: id },
      orderBy: { checkedAt: "desc" },
      take: 60,
      select: {
        id: true,
        ok: true,
        statusCode: true,
        responseMs: true,
        error: true,
        dnsMs: true,
        tcpMs: true,
        tlsMs: true,
        ttfbMs: true,
        totalMs: true,
        checkedAt: true,
      },
    }),
    prisma.check.count({ where: { monitorId: id, checkedAt: { gte: since24 } } }),
    prisma.check.count({ where: { monitorId: id, ok: true, checkedAt: { gte: since24 } } }),
    prisma.check.aggregate({
      _avg: { responseMs: true },
      where: { monitorId: id, ok: true, checkedAt: { gte: since24 } },
    }),
    prisma.check.count({ where: { monitorId: id, checkedAt: { gte: since7d } } }),
    prisma.check.count({ where: { monitorId: id, ok: true, checkedAt: { gte: since7d } } }),
    prisma.incident.findMany({
      where: { monitorId: id },
      orderBy: { startedAt: "desc" },
      take: 10,
    }),
  ]);

  // urut kronologis (lama → baru) buat chart
  const points: CheckPoint[] = [...recentChecks].reverse().map((c) => ({
    t: c.checkedAt.toISOString(),
    ok: c.ok,
    ms: c.responseMs,
    code: c.statusCode,
    error: c.error,
    dns: c.dnsMs,
    tcp: c.tcpMs,
    tls: c.tlsMs,
    ttfb: c.ttfbMs,
    total: c.totalMs,
  }));

  const avgResp = avg24._avg.responseMs;

  const tiles = [
    { label: "Uptime 24 jam", value: pct(up24, total24) },
    { label: "Uptime 7 hari", value: pct(up7, total7) },
    { label: "Avg response (24j)", value: avgResp != null ? `${Math.round(avgResp)} ms` : "—" },
  ];

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-neutral-500 transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
      >
        ← Dashboard
      </Link>

      <FadeIn>
        <header className="mb-8 mt-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight">{monitor.name}</h1>
              <StatusBadge status={monitor.status} />
            </div>
            <MonitorActions id={monitor.id} paused={monitor.paused} />
          </div>
          <p className="mt-1.5 break-all text-sm text-neutral-500">
            {monitor.method} · {monitor.url}
          </p>
          <p className="text-xs text-neutral-400">
            Interval {monitor.intervalSec}s · expect HTTP {monitor.expectedStatus}
            {monitor.lastCheckedAt &&
              ` · terakhir dicek ${monitor.lastCheckedAt.toLocaleString("id-ID")}`}
          </p>
        </header>
      </FadeIn>

      {/* Stat tiles */}
      <Stagger className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StaggerItem className="card p-4">
          <div className="text-xs text-neutral-500">Status</div>
          <div className="mt-2">
            <StatusBadge status={monitor.status} />
          </div>
        </StaggerItem>
        {tiles.map((t) => (
          <StaggerItem key={t.label} className="card p-4">
            <div className="text-xs text-neutral-500">{t.label}</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{t.value}</div>
          </StaggerItem>
        ))}
      </Stagger>

      {/* Network timing breakdown */}
      <section className="mb-10">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          Network — DNS / TCP / TLS / TTFB
        </h2>
        <div className="card p-5">
          <TimingBreakdown points={points} />
        </div>
      </section>

      {/* Uptime timeline */}
      <section className="mb-10">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          Uptime — {points.length} cek terakhir
        </h2>
        <div className="card p-5">
          <UptimeBar points={points} />
        </div>
      </section>

      {/* Response time */}
      <section className="mb-10">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">Response time</h2>
        <div className="card p-5">
          <ResponseChart points={points} />
        </div>
      </section>

      {/* Incidents */}
      <section className="mb-10">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">Riwayat incident</h2>
        {incidents.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">
            Belum ada incident. 🎉
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {incidents.map((inc) => {
              const ongoing = !inc.resolvedAt;
              const dur = (inc.resolvedAt ?? new Date()).getTime() - inc.startedAt.getTime();
              return (
                <li
                  key={inc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white p-3 text-sm dark:border-neutral-800 dark:bg-neutral-900/50"
                >
                  <div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        ongoing
                          ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                          : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400"
                      }`}
                    >
                      {ongoing ? "BERLANGSUNG" : "SELESAI"}
                    </span>
                    <span className="ml-2 text-neutral-500">
                      {inc.cause ?? "Tidak merespons"}
                    </span>
                  </div>
                  <div className="text-xs text-neutral-400">
                    {inc.startedAt.toLocaleString("id-ID")} · durasi {fmtDuration(dur)}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Tabel recent checks (juga = table view untuk aksesibilitas) */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">Cek terakhir</h2>
        <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs text-neutral-500 dark:bg-neutral-900">
              <tr>
                <th className="px-3 py-2 font-medium">Waktu</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">HTTP</th>
                <th className="px-3 py-2 font-medium tabular-nums">DNS</th>
                <th className="px-3 py-2 font-medium tabular-nums">TLS</th>
                <th className="px-3 py-2 font-medium tabular-nums">TTFB</th>
                <th className="px-3 py-2 font-medium tabular-nums">Response</th>
                <th className="px-3 py-2 font-medium">Catatan</th>
              </tr>
            </thead>
            <tbody>
              {[...recentChecks].slice(0, 15).map((c) => (
                <tr key={c.id} className="border-t border-neutral-100 dark:border-neutral-800">
                  <td className="px-3 py-2 text-neutral-500">
                    {c.checkedAt.toLocaleString("id-ID")}
                  </td>
                  <td className="px-3 py-2">
                    <span className={c.ok ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
                      {c.ok ? "UP" : "DOWN"}
                    </span>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{c.statusCode ?? "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{c.dnsMs != null ? `${c.dnsMs.toFixed(1)} ms` : "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{c.tlsMs != null ? `${c.tlsMs.toFixed(1)} ms` : "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{c.ttfbMs != null ? `${c.ttfbMs.toFixed(1)} ms` : "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{c.responseMs != null ? `${c.responseMs} ms` : "—"}</td>
                  <td className="px-3 py-2 text-neutral-400">{c.error ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
