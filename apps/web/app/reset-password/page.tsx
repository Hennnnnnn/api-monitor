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
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
        Link reset tidak valid atau sudah kedaluwarsa. Minta link baru di{" "}
        <Link href="/forgot-password" className="font-medium underline">
          lupa password
        </Link>
        .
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
      <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
        Password berhasil diubah. Mengarahkan ke login...
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <input
        name="password"
        type="password"
        required
        minLength={8}
        placeholder="Password baru (min. 8 karakter)"
        className={inputCls}
      />
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Menyimpan..." : "Simpan password baru"}
      </button>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Password baru</h1>
        <p className="text-sm text-neutral-500">Buat password baru untuk akunmu.</p>
      </div>
      <Suspense fallback={<p className="text-center text-sm text-neutral-500">Memuat...</p>}>
        <ResetForm />
      </Suspense>
    </main>
  );
}
