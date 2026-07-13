import { prisma, type MonitorStatus } from "@api-monitor/db";
import { getCurrentUser } from "@/lib/auth";
import { MonitorForm } from "./monitor-form";

// Selalu render fresh (data monitor berubah tiap saat dari worker).
export const dynamic = "force-dynamic";

const statusStyle: Record<MonitorStatus, string> = {
  UP: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  DOWN: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  PAUSED: "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400",
  PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();

  const monitors = await prisma.monitor.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      checks: { orderBy: { checkedAt: "desc" }, take: 1 },
    },
  });

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-neutral-500">
          {monitors.length} monitor · demo user
        </p>
      </header>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">
          Tambah monitor baru
        </h2>
        <MonitorForm />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">
          Monitor aktif
        </h2>

        {monitors.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700">
            Belum ada monitor. Tambah satu di atas untuk mulai.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {monitors.map((m) => {
              const last = m.checks[0];
              return (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{m.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[m.status]}`}
                      >
                        {m.status}
                      </span>
                    </div>
                    <p className="truncate text-xs text-neutral-500">{m.url}</p>
                  </div>

                  <div className="shrink-0 text-right text-xs text-neutral-500">
                    {last ? (
                      <>
                        <div>{last.responseMs ?? "—"} ms</div>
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
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
