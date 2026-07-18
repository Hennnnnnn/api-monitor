import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@api-monitor/db";
import { requireUser } from "@/lib/session";
import { RoutesManager } from "./routes-manager";
import { AutoApproveSettings } from "./auto-approve-settings";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const project = await prisma.project.findFirst({
    where: { id, userId: user.id },
    include: {
      environments: {
        include: {
          monitors: {
            orderBy: [{ archivedAt: "asc" }, { method: "asc" }, { path: "asc" }],
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!project) notFound();

  const primaryEnv = project.environments[0];
  const allMonitors = project.environments.flatMap((e) => e.monitors);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8">
        <Link href="/projects" className="text-sm text-neutral-500 hover:underline">
          ← Projects
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{project.name}</h1>
        <p className="text-sm text-neutral-500">
          {primaryEnv?.baseUrl ?? "Base URL belum diset"} ·{" "}
          {allMonitors.length} route ditemukan
        </p>
      </header>

      <AutoApproveSettings
        projectId={project.id}
        initialPatterns={project.autoApprovePatterns}
      />

      <RoutesManager
        baseUrl={primaryEnv?.baseUrl ?? null}
        routes={allMonitors.map((m) => ({
          id: m.id,
          method: m.method,
          path: m.path,
          url: m.url,
          sampleUrl: m.sampleUrl,
          paused: m.paused,
          status: m.status,
          archived: m.archivedAt !== null,
          hasParam: (m.path ?? "").includes(":"),
          expectedStatus: m.expectedStatus,
          timeoutMs: m.timeoutMs,
        }))}
      />
    </main>
  );
}
