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
    <main className="mx-auto max-w-3xl px-6 py-10">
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
              <path d="M2 3h20v14H2z M8 21h8 M12 17v4" />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Status Page Publik</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Halaman status yang bisa dibagikan ke pengguna/klien tanpa login
            </p>
          </div>
        </div>
      </header>

      <StatusPageManager
        slug={dbUser?.slug ?? null}
        baseUrl={baseUrl}
        monitors={monitors}
      />
    </main>
  );
}
