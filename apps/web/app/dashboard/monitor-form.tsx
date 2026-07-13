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
      setError("Gagal menyimpan. Cek lagi input-nya (URL harus lengkap http/https).");
      return;
    }

    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  const inputCls =
    "rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900";

  return (
    <form
      onSubmit={onSubmit}
      className="grid grid-cols-1 gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 dark:border-neutral-800 dark:bg-neutral-900/50"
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
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {loading ? "Menyimpan..." : "Tambah Monitor"}
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-500 sm:col-span-2">{error}</p>
      )}
    </form>
  );
}
