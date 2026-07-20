"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const email = String(new FormData(e.currentTarget).get("email"));
    const res = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });
    setLoading(false);
    if (res.error) {
      setError(res.error.message ?? "Gagal mengirim email.");
      return;
    }
    setSent(true);
  }

  const inputCls = "field";

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      {/* Background gradient */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 blur-3xl" />
      </div>

      <div className="card flex flex-col gap-8 p-10 shadow-xl">
        {/* Logo */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-500/30">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
        </div>

        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">Lupa Password</h1>
          <p className="mt-2 text-sm text-slate-500">
            Masukkan email, kami kirim link reset
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-5 dark:border-emerald-900/50 dark:from-emerald-950/50 dark:to-emerald-900/30">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <path d="M22 4 12 14.01l-3-3" />
                </svg>
              </div>
              <div>
                <p className="font-bold text-emerald-900 dark:text-emerald-100">Email Terkirim!</p>
                <p className="mt-0.5 text-sm text-emerald-800 dark:text-emerald-300">
                  Kalau email terdaftar, link reset sudah dikirim. Cek inbox kamu.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div>
              <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Email</label>
              <input name="email" type="email" required placeholder="nama@example.com" className={inputCls} />
            </div>
            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Mengirim...
                </span>
              ) : "Kirim Link Reset"}
            </button>
            {error && (
              <div className="rounded-xl border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                {error}
              </div>
            )}
          </form>
        )}

        <div className="text-center">
          <Link href="/login" className="text-sm font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">
            Kembali ke login
          </Link>
        </div>
      </div>
    </main>
  );
}
