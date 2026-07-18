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
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <Link href="/dashboard" className="text-sm text-neutral-500 hover:underline">
          ← Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Projects</h1>
        <p className="text-sm text-neutral-500">
          Install SDK di app kamu, semua route otomatis terdaftar di sini.
        </p>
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
