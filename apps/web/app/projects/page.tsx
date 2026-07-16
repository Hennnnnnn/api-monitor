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
    include: { _count: { select: { monitors: true } } },
  });

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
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
          baseUrl: p.baseUrl,
          keyPrefix: p.keyPrefix,
          monitorCount: p._count.monitors,
          lastSeenAt: p.lastSeenAt?.toISOString() ?? null,
        }))}
      />
    </main>
  );
}
