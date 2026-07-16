"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Route = {
  id: string;
  method: string;
  path: string | null;
  url: string | null;
  sampleUrl: string | null;
  paused: boolean;
  status: string;
  archived: boolean;
  hasParam: boolean;
  expectedStatus: number;
  timeoutMs: number;
};

// Gabung baseUrl + path jadi tebakan url ping. Route berparam disisakan buat
// diedit user (mis. /users/:id -> /users/123).
function guessUrl(baseUrl: string | null, path: string | null): string {
  if (!path) return "";
  if (!baseUrl) return path;
  return baseUrl.replace(/\/$/, "") + path;
}

export function RoutesManager({
  baseUrl,
  routes,
}: {
  baseUrl: string | null;
  routes: Route[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<Record<string, string>>({});
  // Draft url per-route yang lagi diedit.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, string>>({});
  const [timeoutDrafts, setTimeoutDrafts] = useState<Record<string, string>>({});

  function draftFor(r: Route): string {
    return drafts[r.id] ?? r.url ?? guessUrl(baseUrl, r.path);
  }
  function statusDraftFor(r: Route): string {
    return statusDrafts[r.id] ?? String(r.expectedStatus);
  }
  function timeoutDraftFor(r: Route): string {
    return timeoutDrafts[r.id] ?? String(r.timeoutMs);
  }

  // Approve/aktifkan: simpan url + sampleUrl + expectedStatus/timeoutMs, lalu unpause.
  async function onActivate(r: Route) {
    const url = draftFor(r).trim();
    const expectedStatus = Number(statusDraftFor(r));
    const timeoutMs = Number(timeoutDraftFor(r));
    setBusy(r.id);
    setError((e) => ({ ...e, [r.id]: "" }));

    const res = await fetch(`/api/monitors/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        sampleUrl: r.hasParam ? url : undefined,
        expectedStatus,
        timeoutMs,
        paused: false,
      }),
    });
    setBusy(null);

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError((e) => ({ ...e, [r.id]: body?.error ?? "Gagal mengaktifkan." }));
      return;
    }
    router.refresh();
  }

  async function onPause(r: Route) {
    setBusy(r.id);
    await fetch(`/api/monitors/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paused: true }),
    });
    setBusy(null);
    router.refresh();
  }

  async function onDelete(r: Route) {
    if (!confirm("Hapus route ini beserta history-nya?")) return;
    setBusy(r.id);
    await fetch(`/api/monitors/${r.id}`, { method: "DELETE" });
    setBusy(null);
    router.refresh();
  }

  if (routes.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700">
        Belum ada route. Jalankan app kamu dengan SDK terpasang — route akan
        muncul di sini otomatis.
      </p>
    );
  }

  const active = routes.filter((r) => !r.archived);
  const archived = routes.filter((r) => r.archived);

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-2">
        {active.map((r) => (
          <li
            key={r.id}
            className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/50"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-indigo-100 px-2 py-0.5 font-mono text-xs font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                {r.method}
              </span>
              <span className="font-mono text-sm">{r.path}</span>
              {r.hasParam && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                  butuh sample value
                </span>
              )}
              <span
                className={`ml-auto rounded px-2 py-0.5 text-xs font-medium ${
                  r.paused
                    ? "bg-neutral-100 text-neutral-500 dark:bg-neutral-800"
                    : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                }`}
              >
                {r.paused ? "nonaktif" : "aktif"}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-end gap-2">
              <input
                value={draftFor(r)}
                onChange={(e) =>
                  setDrafts((d) => ({ ...d, [r.id]: e.target.value }))
                }
                placeholder="https://api.contoh.com/users/123"
                className="field flex-1 !py-1.5 font-mono text-xs"
              />
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] leading-none text-neutral-400">
                  status sukses
                </span>
                <input
                  value={statusDraftFor(r)}
                  onChange={(e) =>
                    setStatusDrafts((d) => ({ ...d, [r.id]: e.target.value }))
                  }
                  title="HTTP status yang dianggap sukses (mis. 200)"
                  placeholder="200"
                  className="field !w-16 !py-1.5 font-mono text-xs"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] leading-none text-neutral-400">
                  timeout (ms)
                </span>
                <input
                  value={timeoutDraftFor(r)}
                  onChange={(e) =>
                    setTimeoutDrafts((d) => ({ ...d, [r.id]: e.target.value }))
                  }
                  title="Batas waktu tunggu respons sebelum dianggap down (milidetik)"
                  placeholder="10000"
                  className="field !w-20 !py-1.5 font-mono text-xs"
                />
              </label>
              {r.paused ? (
                <button
                  onClick={() => onActivate(r)}
                  disabled={busy === r.id}
                  className="btn-primary !px-3 !py-1.5 text-xs"
                >
                  {busy === r.id ? "..." : "Aktifkan"}
                </button>
              ) : (
                <button
                  onClick={() => onPause(r)}
                  disabled={busy === r.id}
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                >
                  Nonaktifkan
                </button>
              )}
              <button
                onClick={() => onDelete(r)}
                disabled={busy === r.id}
                className="btn-danger !px-3 !py-1.5 text-xs"
              >
                Hapus
              </button>
            </div>
            {error[r.id] && (
              <p className="mt-1 text-xs text-red-500">{error[r.id]}</p>
            )}
          </li>
        ))}
      </ul>

      {archived.length > 0 && (
        <div>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">
            Diarsipkan ({archived.length}) — hilang dari deploy terbaru
          </h2>
          <ul className="flex flex-col gap-1.5">
            {archived.map((r) => (
              <li
                key={r.id}
                className="flex items-center gap-2 rounded-lg border border-dashed border-neutral-300 p-2.5 text-sm text-neutral-400 dark:border-neutral-700"
              >
                <span className="font-mono text-xs">{r.method}</span>
                <span className="font-mono text-xs line-through">{r.path}</span>
                <button
                  onClick={() => onDelete(r)}
                  className="btn-danger ml-auto !px-2.5 !py-1 text-xs"
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
