"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AutoApproveSettings({
  projectId,
  initialPatterns,
}: {
  projectId: string;
  initialPatterns: string | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialPatterns ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoApprovePatterns: value.trim() }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Gagal menyimpan.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mb-6 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/50">
      <h2 className="text-sm font-semibold">Auto-approve route baru</h2>
      <p className="mt-1 text-xs text-neutral-500">
        Route baru yang cocok pola di bawah langsung aktif tanpa approve manual
        (hanya route tanpa parameter, mis. <code>/api/v1/users</code>, bukan{" "}
        <code>/api/v1/users/:id</code>). Pisahkan pola dengan koma, pakai{" "}
        <code>*</code> sebagai wildcard.
      </p>
      <div className="mt-2 flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="/api/v1/*,/health"
          className="field flex-1 font-mono text-xs"
        />
        <button onClick={onSave} disabled={busy} className="btn-secondary !px-3 !py-1.5 text-xs">
          {busy ? "..." : "Simpan"}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
