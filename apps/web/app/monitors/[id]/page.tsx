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
    <main className="mx-auto max-w-6xl px-6 py-10">
      <Link
        href="/dashboard"
        className="group inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-all hover:text-emerald-600 dark:hover:text-emerald-400"
      >
        <svg className="h-4 w-4 transition-transform group-hover:-translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Kembali ke Dashboard
      </Link>

      <FadeIn>
        <header className="mb-10 mt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 dark:from-emerald-950 dark:to-emerald-900 dark:text-emerald-400">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-3">
                  <h1 className="text-3xl font-bold tracking-tight">{monitor.name}</h1>
                  <StatusBadge status={monitor.status} />
                </div>
                <div className="mb-1 flex items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <span className="font-bold">{monitor.method}</span>
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="break-all text-slate-600 dark:text-slate-400">{monitor.url}</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                    Interval {monitor.intervalSec}s
                  </span>
                  <span className="flex items-center gap-1.5">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <path d="M22 4 12 14.01l-3-3" />
                    </svg>
                    Expect HTTP {monitor.expectedStatus}
                  </span>
                  {monitor.lastCheckedAt && (
                    <span className="flex items-center gap-1.5">
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 6v6l4 2" />
                      </svg>
                      Last check {monitor.lastCheckedAt.toLocaleString("id-ID")}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <MonitorActions id={monitor.id} paused={monitor.paused} />
          </div>
        </header>
      </FadeIn>

      {/* Stat tiles */}
      <Stagger className="mb-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StaggerItem className="card p-6">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <path d="M22 4 12 14.01l-3-3" />
              </svg>
            </div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Status</div>
          </div>
          <div>
            <StatusBadge status={monitor.status} />
          </div>
        </StaggerItem>
        {tiles.map((t) => (
          <StaggerItem key={t.label} className="card p-6">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M3 3v18h18 M7 14l4-4 3 3 5-6" />
                </svg>
              </div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{t.label}</div>
            </div>
            <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">{t.value}</div>
          </StaggerItem>
        ))}
      </Stagger>

      {/* Network timing breakdown */}
      <section className="mb-12">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Network Timing — DNS / TCP / TLS / TTFB
          </h2>
        </div>
        <div className="card p-6">
          <TimingBreakdown points={points} />
        </div>
      </section>

      {/* Uptime timeline */}
      <section className="mb-12">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <path d="M22 4 12 14.01l-3-3" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Uptime Timeline — {points.length} cek terakhir
          </h2>
        </div>
        <div className="card p-6">
          <UptimeBar points={points} />
        </div>
      </section>

      {/* Response time */}
      <section className="mb-12">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 3v18h18 M7 14l4-4 3 3 5-6" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Response Time</h2>
        </div>
        <div className="card p-6">
          <ResponseChart points={points} />
        </div>
      </section>

      {/* Incidents */}
      <section className="mb-12">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Riwayat Incident</h2>
        </div>
        {incidents.length === 0 ? (
          <div className="card p-8 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <path d="M22 4 12 14.01l-3-3" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Belum ada incident</p>
            <p className="mt-1 text-xs text-slate-500">Monitor berjalan lancar tanpa masalah 🎉</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {incidents.map((inc) => {
              const ongoing = !inc.resolvedAt;
              const dur = (inc.resolvedAt ?? new Date()).getTime() - inc.startedAt.getTime();
              return (
                <li
                  key={inc.id}
                  className="card flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div className="flex items-center gap-4">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      ongoing
                        ? "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400"
                    }`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                    </div>
                    <div>
                      <div className="mb-1 flex items-center gap-2">
                        <span
                          className={`rounded-lg px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                            ongoing
                              ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {ongoing ? "Berlangsung" : "Selesai"}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {inc.cause ?? "Tidak merespons"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    <div className="mb-0.5 font-medium">{inc.startedAt.toLocaleString("id-ID")}</div>
                    <div>Durasi {fmtDuration(dur)}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Tabel recent checks (juga = table view untuk aksesibilitas) */}
      <section>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Cek Terakhir</h2>
        </div>
        <div className="overflow-hidden rounded-2xl border-2 border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">HTTP</th>
                  <th className="px-4 py-3 tabular-nums">DNS</th>
                  <th className="px-4 py-3 tabular-nums">TLS</th>
                  <th className="px-4 py-3 tabular-nums">TTFB</th>
                  <th className="px-4 py-3 tabular-nums">Response</th>
                  <th className="px-4 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {[...recentChecks].slice(0, 15).map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/50">
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {c.checkedAt.toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        c.ok
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${c.ok ? "bg-emerald-600" : "bg-red-600"}`} />
                        {c.ok ? "UP" : "DOWN"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums">{c.statusCode ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-400">{c.dnsMs != null ? `${c.dnsMs.toFixed(1)} ms` : "—"}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-400">{c.tlsMs != null ? `${c.tlsMs.toFixed(1)} ms` : "—"}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-400">{c.ttfbMs != null ? `${c.ttfbMs.toFixed(1)} ms` : "—"}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-slate-900 dark:text-slate-100">{c.responseMs != null ? `${c.responseMs} ms` : "—"}</td>
                    <td className="px-4 py-3 text-slate-500">{c.error ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
