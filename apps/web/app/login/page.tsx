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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <FadeIn className="card flex flex-col gap-6 p-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold">
          {mode === "login" ? "Masuk" : "Daftar"}
        </h1>
        <p className="text-sm text-neutral-500">
          {mode === "login"
            ? "Masuk untuk kelola monitor kamu."
            : "Bikin akun buat mulai monitoring."}
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        {mode === "signup" && (
          <input name="name" required placeholder="Nama" className={inputCls} />
        )}
        <input
          name="email"
          type="email"
          required
          placeholder="Email"
          className={inputCls}
        />
        <input
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="Password (min. 8 karakter)"
          className={inputCls}
        />

        {mode === "login" && (
          <Link
            href="/forgot-password"
            className="-mt-1 self-end text-xs text-neutral-500 hover:underline"
          >
            Lupa password?
          </Link>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar"}
        </button>

        {error && <p className="text-sm text-red-500">{error}</p>}
        {info && (
          <p className="rounded-md bg-green-50 p-2 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-300">
            {info}
          </p>
        )}
        {unverified && (
          <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
            Email belum diverifikasi.{" "}
            <button
              type="button"
              onClick={resendVerification}
              className="font-medium underline"
            >
              Kirim ulang verifikasi
            </button>
          </div>
        )}
      </form>

      {googleEnabled && (
        <>
          <div className="flex items-center gap-3 text-xs text-neutral-400">
            <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
            atau
            <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
          </div>
          <button onClick={onGoogle} className="btn-secondary w-full">
            Lanjut dengan Google
          </button>
        </>
      )}

      <p className="text-center text-sm text-neutral-500">
        {mode === "login" ? "Belum punya akun? " : "Sudah punya akun? "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError(null);
          }}
          className="font-medium text-indigo-600 underline dark:text-indigo-400"
        >
          {mode === "login" ? "Daftar" : "Masuk"}
        </button>
      </p>
      </FadeIn>
    </main>
  );
}
