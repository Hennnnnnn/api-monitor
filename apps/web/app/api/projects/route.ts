import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";
import { generateApiKey } from "@/lib/apikey";

const createSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(80),
  baseUrl: z.string().url("Base URL tidak valid").optional().or(z.literal("")),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const projects = await prisma.project.findMany({
    where: { userId: session.user.id },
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
      },
    },
  });
  return NextResponse.json(projects);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const key = generateApiKey();
  const project = await prisma.$transaction(async (tx) => {
    const p = await tx.project.create({
      data: { userId: session.user.id, name: parsed.data.name },
    });
    await tx.environment.create({
      data: {
        projectId: p.id,
        name: "production",
        apiKeyHash: key.hash,
        keyPrefix: key.keyPrefix,
        baseUrl: parsed.data.baseUrl || null,
      },
    });
    return p;
  });

  // plaintext key HANYA dikirim sekali di sini; setelah ini tak bisa dilihat lagi.
  return NextResponse.json(
    { id: project.id, name: project.name, apiKey: key.plaintext },
    { status: 201 },
  );
}
