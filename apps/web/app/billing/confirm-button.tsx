"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ConfirmButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function check() {
    setLoading(true);
    setMsg(null);
    const res = await fetch("/api/billing/confirm", { method: "POST" });
    const body = (await res.json().catch(() => null)) as
      | { upgraded?: boolean; status?: string; message?: string; error?: string }
      | null;
    setLoading(false);

    if (!res.ok) {
      setMsg(body?.error ?? "Gagal cek status.");
      return;
    }
    if (body?.upgraded) {
      router.refresh(); // plan sudah PRO, muat ulang halaman
      return;
    }
    setMsg(
      body?.message ??
        (body?.status === "PENDING"
          ? "Pembayaran masih diproses. Coba lagi sebentar."
          : "Belum ada pembayaran yang berhasil."),
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button onClick={check} disabled={loading} className="btn-secondary w-fit">
        {loading ? "Mengecek..." : "Cek status pembayaran"}
      </button>
      {msg && <p className="text-xs text-neutral-500">{msg}</p>}
    </div>
  );
}
