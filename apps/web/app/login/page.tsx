"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient, signIn, signUp, googleEnabled } from "@/lib/auth-client";
import { FadeIn } from "@/components/motion";

type Mode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [unverified, setUnverified] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    setUnverified(null);

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const name = String(form.get("name") ?? "");

    if (mode === "signup") {
      const res = await signUp.email({ email, password, name, callbackURL: "/dashboard" });
      setLoading(false);
      if (res.error) {
        setError(res.error.message ?? "Gagal daftar. Coba lagi.");
        return;
      }
      // requireEmailVerification: belum ada session, minta verifikasi dulu.
      (e.target as HTMLFormElement).reset();
      setInfo("Akun dibuat! Cek email kamu untuk verifikasi sebelum masuk.");
      return;
    }

    const res = await signIn.email({ email, password });
    setLoading(false);
    if (res.error) {
      // 403 = email belum diverifikasi.
      if (res.error.status === 403) {
        setUnverified(email);
      } else {
        setError(res.error.message ?? "Email atau password salah.");
      }
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function resendVerification() {
    if (!unverified) return;
    setInfo(null);
    await authClient.sendVerificationEmail({ email: unverified, callbackURL: "/dashboard" });
    setUnverified(null);
    setInfo("Email verifikasi dikirim ulang. Cek inbox kamu.");
  }

  async function onGoogle() {
    setError(null);
    await signIn.social({ provider: "google", callbackURL: "/dashboard" });
  }

  const inputCls =
    "field";

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      {/* Background gradient */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 blur-3xl" />
      </div>

      <FadeIn className="card flex flex-col gap-8 p-10 shadow-xl">
      {/* Logo */}
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-500/30">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M3 12h4l3 8 4-16 3 8h4" />
        </svg>
      </div>

      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">
          {mode === "login" ? "Selamat Datang" : "Daftar Akun"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {mode === "login"
            ? "Masuk untuk kelola monitor kamu"
            : "Bikin akun buat mulai monitoring"}
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {mode === "signup" && (
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Nama Lengkap</label>
            <input name="name" required placeholder="Masukkan nama kamu" className={inputCls} />
          </div>
        )}
        <div>
          <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Email</label>
          <input
            name="email"
            type="email"
            required
            placeholder="nama@example.com"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Password</label>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Minimal 8 karakter"
            className={inputCls}
          />
        </div>

        {mode === "login" && (
          <Link
            href="/forgot-password"
            className="-mt-2 self-end text-xs font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
          >
            Lupa password?
          </Link>
        )}

        <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Memproses...
            </span>
          ) : mode === "login" ? "Masuk Sekarang" : "Daftar Sekarang"}
        </button>

        {error && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}
        {info && (
          <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
            {info}
          </div>
        )}
        {unverified && (
          <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            <p className="mb-2">Email belum diverifikasi</p>
            <button
              type="button"
              onClick={resendVerification}
              className="font-semibold underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-200"
            >
              Kirim ulang verifikasi
            </button>
          </div>
        )}
      </form>

      {googleEnabled && (
        <>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            atau lanjut dengan
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>
          <button onClick={onGoogle} className="btn-secondary group w-full">
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Lanjut dengan Google
          </button>
        </>
      )}

      <div className="text-center">
        <span className="text-sm text-slate-500">
          {mode === "login" ? "Belum punya akun? " : "Sudah punya akun? "}
        </span>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError(null);
          }}
          className="text-sm font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
        >
          {mode === "login" ? "Daftar sekarang" : "Masuk di sini"}
        </button>
      </div>
      </FadeIn>
    </main>
  );
}
