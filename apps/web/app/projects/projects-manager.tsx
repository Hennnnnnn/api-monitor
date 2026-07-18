"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Env = {
  name: string;
  baseUrl: string | null;
  keyPrefix: string;
  monitorCount: number;
  lastSeenAt: string | null;
};

type Project = {
  id: string;
  name: string;
  autoApprovePatterns: string | null;
  envs: Env[];
};

export function ProjectsManager({
  initialProjects,
}: {
  initialProjects: Project[];
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Key plaintext hasil create/rotate — tampil sekali, hilang setelah refresh.
  const [freshKey, setFreshKey] = useState<{ name: string; apiKey: string } | null>(null);

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAdding(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name")).trim(),
      baseUrl: String(form.get("baseUrl") ?? "").trim(),
    };

    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setAdding(false);

    if (!res.ok) {
      setError("Gagal membuat project. Cek nama & base URL.");
      return;
    }
    const body = (await res.json()) as { name: string; apiKey: string };
    setFreshKey({ name: body.name, apiKey: body.apiKey });
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  async function onRotate(id: string, name: string) {
    if (!confirm("Rotasi key? Key lama langsung tidak berlaku dan SDK harus diupdate.")) return;
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rotateKey: true }),
    });
    if (res.ok) {
      const body = (await res.json()) as { apiKey?: string };
      if (body.apiKey) setFreshKey({ name, apiKey: body.apiKey });
      router.refresh();
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Hapus project? Semua monitor + history-nya ikut terhapus.")) return;
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    router.refresh();
  }

  const inputCls = "field flex-1";

  return (
    <div className="flex flex-col gap-6">
      {/* Key baru — tampil sekali */}
      {freshKey && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-4 text-sm dark:border-green-900/50 dark:bg-green-900/20">
          <p className="mb-1 font-medium text-green-800 dark:text-green-300">
            API key untuk “{freshKey.name}” — salin sekarang, tidak akan ditampilkan lagi:
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 select-all break-all rounded bg-white px-2 py-1.5 font-mono text-xs dark:bg-neutral-900">
              {freshKey.apiKey}
            </code>
            <button
              onClick={() => navigator.clipboard.writeText(freshKey.apiKey)}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              Salin
            </button>
            <button
              onClick={() => setFreshKey(null)}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Cara pakai */}
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-400">
        <p className="mb-1 font-medium text-neutral-800 dark:text-neutral-200">
          Cara pakai:
        </p>
        <ol className="list-decimal pl-5">
          <li>Buat project di bawah, salin API key-nya.</li>
          <li>
            Di app Express kamu: <code>npm i @api-monitor/express</code>
          </li>
          <li>
            Set env <code>API_MONITOR_KEY</code> &amp; <code>API_MONITOR_BASE_URL</code>,
            lalu <code>apiMonitor(app)</code> setelah semua route terdaftar.
          </li>
          <li>Route otomatis muncul di project (default nonaktif — approve yang mau di-ping).</li>
        </ol>
      </div>

      {/* Form tambah */}
      <form onSubmit={onAdd} className="flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input name="name" required placeholder="Nama project (mis. API Produksi)" className={inputCls} />
          <input name="baseUrl" type="url" placeholder="https://api.contoh.com (opsional)" className={inputCls} />
          <button type="submit" disabled={adding} className="btn-primary">
            {adding ? "..." : "Buat"}
          </button>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </form>

      {/* Daftar project */}
      {initialProjects.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">
          Belum ada project. Buat satu di atas untuk mulai auto-discovery route.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {initialProjects.map((p) => {
            const primaryEnv = p.envs[0];
            return (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link href={`/projects/${p.id}`} className="font-semibold hover:underline">
                      {p.name}
                    </Link>
                    {primaryEnv && (
                      <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-xs text-neutral-500 dark:bg-neutral-800">
                        {primaryEnv.keyPrefix}…
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {p.envs.reduce((sum, e) => sum + e.monitorCount, 0)} route
                    {primaryEnv?.baseUrl ? ` · ${primaryEnv.baseUrl}` : ""}
                    {primaryEnv?.lastSeenAt
                      ? ` · aktif ${new Date(primaryEnv.lastSeenAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}`
                      : " · belum ada ingest"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/projects/${p.id}`} className="btn-secondary !px-3 !py-1.5 text-xs">
                    Lihat route
                  </Link>
                  <button
                    onClick={() => onRotate(p.id, p.name)}
                    className="btn-secondary !px-3 !py-1.5 text-xs"
                  >
                    Rotasi key
                  </button>
                  <button
                    onClick={() => onDelete(p.id)}
                    className="btn-danger !px-3 !py-1.5 text-xs"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
