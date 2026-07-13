import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="rounded-full border border-neutral-300 px-3 py-1 text-xs text-neutral-500 dark:border-neutral-700">
        MVP · solo project
      </span>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Tau duluan pas API/website lu down.
      </h1>
      <p className="max-w-xl text-neutral-600 dark:text-neutral-400">
        Monitoring uptime, response time, dan status code untuk endpoint kamu.
        Notifikasi langsung ke Telegram (WhatsApp menyusul) — bukan cuma email
        yang jarang kebuka.
      </p>
      <Link
        href="/dashboard"
        className="rounded-lg bg-neutral-900 px-5 py-2.5 font-medium text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
      >
        Buka Dashboard →
      </Link>
    </main>
  );
}
