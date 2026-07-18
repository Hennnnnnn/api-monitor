import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";
import { generateApiKey } from "@/lib/apikey";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  baseUrl: z.string().url().optional().or(z.literal("")),
  autoApprovePatterns: z.string().trim().max(2048).optional().or(z.literal("")),
  rotateKey: z.literal(true).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  // Guard kepemilikan.
  const project = await prisma.project.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!project) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Project-level fields.
  const projectData: { name?: string; autoApprovePatterns?: string | null } = {};
  if (parsed.data.name !== undefined) projectData.name = parsed.data.name;
  if (parsed.data.autoApprovePatterns !== undefined)
    projectData.autoApprovePatterns = parsed.data.autoApprovePatterns || null;

  // Environment-level fields (update first env).
  const envData: { baseUrl?: string | null; apiKeyHash?: string; keyPrefix?: string } = {};
  if (parsed.data.baseUrl !== undefined) envData.baseUrl = parsed.data.baseUrl || null;

  let newKey: string | undefined;
  if (parsed.data.rotateKey) {
    const key = generateApiKey();
    envData.apiKeyHash = key.hash;
    envData.keyPrefix = key.keyPrefix;
    newKey = key.plaintext;
  }

  const hasProjectChanges = Object.keys(projectData).length > 0;
  const hasEnvChanges = Object.keys(envData).length > 0;

  if (!hasProjectChanges && !hasEnvChanges) {
    return NextResponse.json({ error: "Tak ada perubahan." }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    if (hasProjectChanges) {
      await tx.project.update({ where: { id }, data: projectData });
    }
    if (hasEnvChanges) {
      const env = await tx.environment.findFirst({
        where: { projectId: id },
        orderBy: { createdAt: "asc" },
      });
      if (env) {
        await tx.environment.update({ where: { id: env.id }, data: envData });
      }
    }
  });

  return NextResponse.json({ ok: true, ...(newKey ? { apiKey: newKey } : {}) });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  // monitors project ikut terhapus (onDelete: Cascade), termasuk checks/incidents.
  const result = await prisma.project.deleteMany({
    where: { id, userId: session.user.id },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
