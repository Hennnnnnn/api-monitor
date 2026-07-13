"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MonitorForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const payload = {
      name: form.get("name"),
      url: form.get("url"),
      method: form.get("method"),
      intervalSec: form.get("intervalSec"),
      expectedStatus: form.get("expectedStatus"),
    };

    const res = await fetch("/api/monitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setLoading(false);

    if (!res.ok) {
      // 403 = batas paket; tampilkan pesan spesifik dari server.
      const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
      const msg =
        typeof body?.error === "string"
          ? body.error
          : "Gagal menyimpan. Cek lagi input-nya (URL harus lengkap http/https).";
      setError(msg);
      return;
    }

    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  const inputCls = "field";

  return (
    <form
      onSubmit={onSubmit}
      className="card grid grid-cols-1 gap-3 p-5 sm:grid-cols-2"
    >
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-neutral-500">Nama</label>
        <input name="name" required placeholder="API Produksi" className={inputCls} />
      </div>

      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-neutral-500">URL</label>
        <input
          name="url"
          required
          type="url"
          placeholder="https://api.contoh.com/health"
          className={inputCls}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-neutral-500">Method</label>
        <select name="method" defaultValue="GET" className={inputCls}>
          <option value="GET">GET</option>
          <option value="HEAD">HEAD</option>
          <option value="POST">POST</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-neutral-500">Interval (detik)</label>
        <input
          name="intervalSec"
          type="number"
          min={30}
          defaultValue={300}
          className={inputCls}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-neutral-500">Expected status</label>
        <input
          name="expectedStatus"
          type="number"
          min={100}
          max={599}
          defaultValue={200}
          className={inputCls}
        />
      </div>

      <div className="flex items-end">
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Menyimpan..." : "Tambah Monitor"}
        </button>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-2.5 text-sm text-red-600 sm:col-span-2 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
