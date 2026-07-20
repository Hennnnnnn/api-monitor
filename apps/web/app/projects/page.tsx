import Link from "next/link";
import { prisma } from "@api-monitor/db";
import { requireUser } from "@/lib/session";
import { ProjectsManager } from "./projects-manager";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await requireUser();

  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      environments: {
        select: {
          name: true,
          baseUrl: true,
          keyPrefix: true,
          lastSeenAt: true,
          _count: { select: { monitors: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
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
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Install SDK di app kamu, semua route otomatis terdaftar di sini
            </p>
          </div>
        </div>
      </header>

      <ProjectsManager
        initialProjects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          autoApprovePatterns: p.autoApprovePatterns,
          envs: p.environments.map((e) => ({
            name: e.name,
            baseUrl: e.baseUrl,
            keyPrefix: e.keyPrefix,
            monitorCount: e._count.monitors,
            lastSeenAt: e.lastSeenAt?.toISOString() ?? null,
          })),
        }))}
      />
    </main>
  );
}
