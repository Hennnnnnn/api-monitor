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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Lupa password</h1>
        <p className="text-sm text-neutral-500">
          Masukkan email, kami kirim link reset.
        </p>
      </div>

      {sent ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
          Kalau email terdaftar, link reset sudah dikirim. Cek inbox kamu.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <input name="email" type="email" required placeholder="Email" className={inputCls} />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Mengirim..." : "Kirim link reset"}
          </button>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </form>
      )}

      <p className="text-center text-sm text-neutral-500">
        <Link href="/login" className="font-medium text-indigo-600 underline dark:text-indigo-400">
          Kembali ke login
        </Link>
      </p>
    </main>
  );
}
