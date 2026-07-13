import Link from "next/link";
import { prisma } from "@api-monitor/db";
import { requireUser } from "@/lib/session";
import { StatusPageManager } from "./status-page-manager";

export const dynamic = "force-dynamic";

export default async function StatusPageSettings() {
  const user = await requireUser();

  const [dbUser, monitors] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { slug: true } }),
    prisma.monitor.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, isPublic: true },
    }),
  ]);

  const baseUrl = process.env.BETTER_AUTH_URL ?? "";

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <Link href="/dashboard" className="text-sm text-neutral-500 hover:underline">
          ← Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Status Page Publik</h1>
        <p className="text-sm text-neutral-500">
          Halaman status yang bisa dibagikan ke pengguna/klien tanpa login.
        </p>
      </header>

      <StatusPageManager
        slug={dbUser?.slug ?? null}
        baseUrl={baseUrl}
        monitors={monitors}
      />
    </main>
  );
}
