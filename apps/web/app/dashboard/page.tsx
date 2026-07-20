import Link from "next/link";
import { prisma } from "@api-monitor/db";
import { requireUser } from "@/lib/session";
import { StatusBadge } from "@/components/status-badge";
import { Stagger, StaggerItem, FadeIn } from "@/components/motion";
import { MonitorForm } from "./monitor-form";
import { UserMenu } from "./user-menu";

// Selalu render fresh (data monitor berubah tiap saat dari worker).
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  // Dashboard utama tampil monitor yang punya target ping; route discovered yang
  // belum di-approve (url null) & yang diarsipkan diurus di halaman project.
  const monitors = await prisma.monitor.findMany({
    where: { userId: user.id, archivedAt: null, url: { not: null } },
    orderBy: { createdAt: "desc" },
    include: { checks: { orderBy: { checkedAt: "desc" }, take: 1 } },
  });

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-12 flex flex-wrap items-center justify-between gap-6">
        <Link href="/dashboard" className="group flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition-transform group-hover:scale-105">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h4l3 8 4-16 3 8h4" />
            </svg>
          </span>
          <span className="text-xl font-bold tracking-tight">API Monitor</span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/projects" className="nav-link">Projects</Link>
          <Link href="/billing" className="nav-link">Paket</Link>
          <Link href="/status-page" className="nav-link">Status Page</Link>
          <Link href="/notifications" className="nav-link">Notifikasi</Link>
          <div className="ml-2 h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div className="ml-1">
            <UserMenu email={user.email} />
          </div>
        </nav>
      </header>

      <FadeIn>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-slate-500">{monitors.length} monitor aktif</p>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.05}>
        <section className="mb-12">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Tambah Monitor Baru
            </h2>
          </div>
          <MonitorForm />
        </section>
      </FadeIn>

      <section>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12h4l3 8 4-16 3 8h4" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Monitor Aktif
          </h2>
        </div>

        {monitors.length === 0 ? (
          <FadeIn>
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-12 text-center dark:border-slate-800 dark:bg-slate-900/30">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-900">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 12h4l3 8 4-16 3 8h4" />
                </svg>
              </div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Belum ada monitor</p>
              <p className="mt-1 text-xs text-slate-500">Tambah satu di atas untuk mulai monitoring</p>
            </div>
          </FadeIn>
        ) : (
          <Stagger className="flex flex-col gap-3">
            {monitors.map((m) => {
              const last = m.checks[0];
              return (
                <StaggerItem key={m.id}>
                  <Link
                    href={`/monitors/${m.id}`}
                    className="card card-hover group flex items-center justify-between gap-6 p-5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 dark:from-emerald-950 dark:to-emerald-900 dark:text-emerald-400">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M12 6v6l4 2" />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <div className="mb-1 flex items-center gap-2.5">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">{m.name}</span>
                          <StatusBadge status={m.status} />
                        </div>
                        <p className="truncate text-sm text-slate-500">{m.url}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-6 text-right">
                      {last ? (
                        <>
                          <div>
                            <div className="text-xs text-slate-400">Response Time</div>
                            <div className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                              {last.responseMs ?? "—"} <span className="text-sm font-normal text-slate-500">ms</span>
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-400">Last Check</div>
                            <div className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-300">
                              {last.checkedAt.toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </>
                      ) : (
                        <span className="text-sm text-slate-400">Belum dicek</span>
                      )}
                      <svg className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        )}
      </section>
    </main>
  );
}
