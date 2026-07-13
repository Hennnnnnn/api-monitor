"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Channel = { id: string; type: string; target: string };

type TestState = { status: "idle" | "loading" | "ok" | "error"; message?: string };

export function ChannelsManager({
  initialChannels,
  telegramConfigured,
}: {
  initialChannels: Channel[];
  telegramConfigured: boolean;
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tests, setTests] = useState<Record<string, TestState>>({});

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAdding(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const target = String(form.get("target")).trim();

    const res = await fetch("/api/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "TELEGRAM", target }),
    });

    setAdding(false);

    if (!res.ok) {
      setError("Gagal menambah channel. Pastikan chat id terisi.");
      return;
    }
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  async function onDelete(id: string) {
    await fetch(`/api/channels/${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function onTest(id: string) {
    setTests((t) => ({ ...t, [id]: { status: "loading" } }));
    const res = await fetch(`/api/channels/${id}/test`, { method: "POST" });
    if (res.ok) {
      setTests((t) => ({
        ...t,
        [id]: { status: "ok", message: "Terkirim! Cek Telegram kamu." },
      }));
    } else {
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setTests((t) => ({
        ...t,
        [id]: { status: "error", message: body?.error ?? "Gagal mengirim." },
      }));
    }
  }

  const inputCls = "field flex-1";

  return (
    <div className="flex flex-col gap-6">
      {!telegramConfigured && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300">
          <b>TELEGRAM_BOT_TOKEN belum diset</b> di server. Tambah channel tetap
          bisa, tapi alert & tombol tes belum akan terkirim sampai token diisi
          di <code>.env</code>.
        </div>
      )}

      {/* Cara dapat chat id */}
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-400">
        <p className="mb-1 font-medium text-neutral-800 dark:text-neutral-200">
          Cara dapat chat id Telegram:
        </p>
        <ol className="list-decimal pl-5">
          <li>
            Chat bot kamu dulu sekali (kirim <code>/start</code>), biar bot boleh
            mengirim pesan ke kamu.
          </li>
          <li>
            Buka <b>@userinfobot</b> di Telegram, dia balas <b>Id</b> kamu.
          </li>
          <li>Tempel angka id itu di bawah, lalu klik Tambah &amp; Tes.</li>
        </ol>
      </div>

      {/* Form tambah */}
      <form onSubmit={onAdd} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            name="target"
            required
            placeholder="Chat id Telegram (mis. 123456789)"
            className={inputCls}
          />
          <button type="submit" disabled={adding} className="btn-primary">
            {adding ? "..." : "Tambah"}
          </button>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </form>

      {/* Daftar channel */}
      {initialChannels.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">
          Belum ada channel. Tambah chat id Telegram di atas.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {initialChannels.map((c) => {
            const test = tests[c.id];
            return (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900/50"
              >
                <div className="min-w-0">
                  <span className="rounded bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                    {c.type}
                  </span>
                  <span className="ml-2 text-sm">{c.target}</span>
                  {test?.message && (
                    <p
                      className={`mt-1 text-xs ${
                        test.status === "ok"
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-500"
                      }`}
                    >
                      {test.message}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onTest(c.id)}
                    disabled={test?.status === "loading"}
                    className="btn-secondary !px-3 !py-1.5 text-xs"
                  >
                    {test?.status === "loading" ? "Mengirim..." : "Tes"}
                  </button>
                  <button
                    onClick={() => onDelete(c.id)}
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
