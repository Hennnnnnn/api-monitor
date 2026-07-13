"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Monitor = { id: string; name: string; isPublic: boolean };

export function StatusPageManager({
  slug: initialSlug,
  baseUrl,
  monitors,
}: {
  slug: string | null;
  baseUrl: string;
  monitors: Monitor[];
}) {
  const router = useRouter();
  const [slug, setSlug] = useState(initialSlug ?? "");
  const [savedSlug, setSavedSlug] = useState(initialSlug);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveSlug(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch("/api/status-page", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
    setSaving(false);
    const body = (await res.json().catch(() => null)) as
      | { slug?: string; error?: string }
      | null;
    if (!res.ok) {
      setError(body?.error ?? "Gagal menyimpan slug.");
      return;
    }
    setSavedSlug(body?.slug ?? slug);
  }

  async function toggle(id: string, next: boolean) {
    await fetch(`/api/monitors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic: next }),
    });
    router.refresh();
  }

  const publicUrl = savedSlug ? `${baseUrl}/status/${savedSlug}` : null;

  const inputCls = "field flex-1";

  return (
    <div className="flex flex-col gap-8">
      {/* Slug */}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-neutral-500">Alamat halaman</h2>
        <form onSubmit={saveSlug} className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-neutral-400">{baseUrl}/status/</span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              placeholder="nama-kamu"
              className={inputCls}
            />
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "..." : "Simpan"}
            </button>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </form>

        {publicUrl && (
          <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm dark:border-green-900/50 dark:bg-green-900/20">
            <span className="text-green-800 dark:text-green-300">Halaman aktif: </span>
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium underline"
            >
              {publicUrl}
            </a>
          </div>
        )}
      </section>

      {/* Pilih monitor publik */}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-neutral-500">
          Monitor yang ditampilkan
        </h2>
        {monitors.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">
            Belum ada monitor.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {monitors.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/50"
              >
                <span className="text-sm font-medium">{m.name}</span>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-500">
                  <input
                    type="checkbox"
                    defaultChecked={m.isPublic}
                    onChange={(e) => toggle(m.id, e.target.checked)}
                    className="h-4 w-4 accent-neutral-900 dark:accent-white"
                  />
                  Tampilkan
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
