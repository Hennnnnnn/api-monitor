"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const err = params.get("error");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const inputCls = "field";

  if (!token || err) {
    return (
      <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div>
            <p className="font-bold text-red-900 dark:text-red-100">Link Tidak Valid</p>
            <p className="mt-0.5 text-sm text-red-800 dark:text-red-300">
              Link reset tidak valid atau sudah kedaluwarsa. Minta link baru di{" "}
              <Link href="/forgot-password" className="font-semibold underline underline-offset-2 hover:text-red-900 dark:hover:text-red-200">
                lupa password
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const newPassword = String(new FormData(e.currentTarget).get("password"));
    const res = await authClient.resetPassword({ newPassword, token: token! });
    setLoading(false);
    if (res.error) {
      setError(res.error.message ?? "Gagal reset password.");
      return;
    }
    setDone(true);
    setTimeout(() => router.push("/login"), 1500);
  }

  if (done) {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-5 dark:border-emerald-900/50 dark:from-emerald-950/50 dark:to-emerald-900/30">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <path d="M22 4 12 14.01l-3-3" />
            </svg>
          </div>
          <div>
            <p className="font-bold text-emerald-900 dark:text-emerald-100">Berhasil!</p>
            <p className="mt-0.5 text-sm text-emerald-800 dark:text-emerald-300">
              Password berhasil diubah. Mengarahkan ke login...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Password Baru</label>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="Minimal 8 karakter"
          className={inputCls}
        />
      </div>
      <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
        {loading ? (
          <span className="flex items-center gap-2">
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Menyimpan...
          </span>
        ) : "Simpan Password Baru"}
      </button>
      {error && (
        <div className="rounded-xl border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      )}
    </form>
  );
}

export default function ResetPasswordPage() {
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
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">Password Baru</h1>
          <p className="mt-2 text-sm text-slate-500">Buat password baru untuk akunmu</p>
        </div>

        <Suspense fallback={
          <div className="flex items-center justify-center py-8">
            <svg className="h-8 w-8 animate-spin text-emerald-600" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        }>
          <ResetForm />
        </Suspense>
      </div>
    </main>
  );
}
