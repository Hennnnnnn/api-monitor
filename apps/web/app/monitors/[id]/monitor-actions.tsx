"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";

export function MonitorActions({
  id,
  paused,
}: {
  id: string;
  paused: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function togglePause() {
    setBusy(true);
    await fetch(`/api/monitors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paused: !paused }),
    });
    setBusy(false);
    router.refresh();
  }

  async function remove() {
    setBusy(true);
    const res = await fetch(`/api/monitors/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  return (
    <div className="flex gap-2">
      <button onClick={togglePause} disabled={busy} className="btn-secondary !px-3 !py-2 text-xs">
        {paused ? "Lanjutkan" : "Jeda"}
      </button>
      <button
        onClick={() => setConfirmOpen(true)}
        disabled={busy}
        className="btn-danger !px-3 !py-2 text-xs"
      >
        Hapus
      </button>

      <ConfirmDialog
        open={confirmOpen}
        title="Hapus monitor?"
        description="Semua riwayat cek & incident monitor ini ikut terhapus permanen. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Hapus monitor"
        loading={busy}
        onConfirm={remove}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
