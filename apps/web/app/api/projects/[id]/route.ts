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
  const owned = await prisma.project.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const data: {
    name?: string;
    baseUrl?: string | null;
    autoApprovePatterns?: string | null;
    apiKeyHash?: string;
    keyPrefix?: string;
  } = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.baseUrl !== undefined) data.baseUrl = parsed.data.baseUrl || null;
  if (parsed.data.autoApprovePatterns !== undefined)
    data.autoApprovePatterns = parsed.data.autoApprovePatterns || null;

  // Rotasi key: invalidate key lama, kembalikan plaintext baru sekali.
  let newKey: string | undefined;
  if (parsed.data.rotateKey) {
    const key = generateApiKey();
    data.apiKeyHash = key.hash;
    data.keyPrefix = key.keyPrefix;
    newKey = key.plaintext;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Tak ada perubahan." }, { status: 400 });
  }

  await prisma.project.update({ where: { id }, data });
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
