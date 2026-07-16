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
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow-sm shadow-indigo-500/30">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h4l3 8 4-16 3 8h4" />
            </svg>
          </span>
          <span className="text-lg font-bold tracking-tight">API Monitor</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/projects" className="nav-link">Projects</Link>
          <Link href="/billing" className="nav-link">Paket</Link>
          <Link href="/status-page" className="nav-link">Status Page</Link>
          <Link href="/notifications" className="nav-link">Notifikasi</Link>
          <span className="ml-2">
            <UserMenu email={user.email} />
          </span>
        </div>
      </header>

      <FadeIn>
        <div className="mb-3 flex items-baseline justify-between">
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <span className="text-sm text-neutral-500">{monitors.length} monitor</span>
        </div>
      </FadeIn>

      <FadeIn delay={0.05}>
        <section className="mb-10">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">
            Tambah monitor baru
          </h2>
          <MonitorForm />
        </section>
      </FadeIn>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          Monitor aktif
        </h2>

        {monitors.length === 0 ? (
          <FadeIn>
            <p className="rounded-2xl border border-dashed border-neutral-300 p-10 text-center text-sm text-neutral-500 dark:border-neutral-700">
              Belum ada monitor. Tambah satu di atas untuk mulai.
            </p>
          </FadeIn>
        ) : (
          <Stagger className="flex flex-col gap-2.5">
            {monitors.map((m) => {
              const last = m.checks[0];
              return (
                <StaggerItem key={m.id}>
                  <Link
                    href={`/monitors/${m.id}`}
                    className="card card-hover flex items-center justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{m.name}</span>
                        <StatusBadge status={m.status} />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-neutral-500">{m.url}</p>
                    </div>
                    <div className="shrink-0 text-right text-xs text-neutral-500">
                      {last ? (
                        <>
                          <div className="font-medium tabular-nums text-neutral-700 dark:text-neutral-300">
                            {last.responseMs ?? "—"} ms
                          </div>
                          <div>
                            {last.checkedAt.toLocaleTimeString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </>
                      ) : (
                        <span>belum dicek</span>
                      )}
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
