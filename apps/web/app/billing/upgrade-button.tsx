"use client";

import { useState } from "react";

export function UpgradeButton({
  label,
  disabled,
  disabledReason,
}: {
  label: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/billing/checkout", { method: "POST" });
    const body = (await res.json().catch(() => null)) as
      | { redirectUrl?: string; error?: string }
      | null;
    if (!res.ok || !body?.redirectUrl) {
      setError(body?.error ?? "Gagal memulai pembayaran.");
      setLoading(false);
      return;
    }
    window.location.href = body.redirectUrl; // ke halaman Snap Midtrans
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={go}
        disabled={disabled || loading}
        title={disabled ? disabledReason : undefined}
        className="btn-primary w-fit"
      >
        {loading ? "Menyiapkan pembayaran..." : label}
      </button>
      {disabled && disabledReason && (
        <p className="text-xs text-neutral-500">{disabledReason}</p>
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
