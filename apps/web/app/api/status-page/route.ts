import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, Prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";

const schema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/,
      "Slug: huruf kecil/angka/strip, 1-40 karakter, tak diawali/diakhiri strip.",
    ),
});

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors.slug?.[0] ?? "Slug tidak valid." },
      { status: 400 },
    );
  }

  try {
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { slug: parsed.data.slug },
    });
    return NextResponse.json({ slug: user.slug });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ error: "Slug sudah dipakai orang lain." }, { status: 409 });
    }
    throw e;
  }
}
