import Link from "next/link";
import { prisma } from "@api-monitor/db";
import { requireUser } from "@/lib/session";
import { getPlanState } from "@/lib/plan";
import { PLANS, formatIDR, type PlanTier } from "@/lib/plans";
import { syncOrder } from "@/lib/billing";
import { UpgradeButton } from "./upgrade-button";
import { ConfirmButton } from "./confirm-button";

export const dynamic = "force-dynamic";

function PlanCard({
  tier,
  current,
  monitorCount,
}: {
  tier: PlanTier;
  current: boolean;
  monitorCount: number;
}) {
  const p = PLANS[tier];
  const isFree = tier === "FREE";
  return (
    <div
      className={`relative flex flex-col gap-5 rounded-2xl border-2 p-7 transition-all ${
        current
          ? "border-emerald-500 bg-gradient-to-br from-emerald-50 to-emerald-100/50 shadow-lg shadow-emerald-500/10 dark:border-emerald-600 dark:from-emerald-950/50 dark:to-emerald-900/30"
          : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50"
      }`}
    >
      {current && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 px-3 py-1 text-xs font-bold text-white shadow-md shadow-emerald-500/30">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <path d="M22 4 12 14.01l-3-3" />
            </svg>
            Paket Aktif
          </span>
        </div>
      )}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xl font-bold">{p.name}</h3>
          {isFree && (
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              GRATIS
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-bold">
            {p.priceIDR === 0 ? "Rp 0" : formatIDR(p.priceIDR)}
          </span>
          {p.priceIDR > 0 && (
            <span className="text-sm font-medium text-slate-500">/bulan</span>
          )}
        </div>
      </div>
      <ul className="flex flex-col gap-3 text-sm">
        <li className="flex items-center gap-3">
          <svg className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <path d="M22 4 12 14.01l-3-3" />
          </svg>
          <span>
            Hingga <b>{p.maxMonitors} monitor</b>
            {tier === "FREE" && current && ` (${monitorCount} dipakai)`}
          </span>
        </li>
        <li className="flex items-center gap-3">
          <svg className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <path d="M22 4 12 14.01l-3-3" />
          </svg>
          <span>Interval cek <b>minimal {p.minIntervalSec / 60} menit</b></span>
        </li>
        <li className="flex items-center gap-3">
          <svg className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <path d="M22 4 12 14.01l-3-3" />
          </svg>
          <span>Notifikasi Telegram</span>
        </li>
        <li className="flex items-center gap-3">
          <svg className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <path d="M22 4 12 14.01l-3-3" />
          </svg>
          <span>Status page publik</span>
        </li>
      </ul>
    </div>
  );
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;

  // Sinkron saat user balik dari Midtrans (redirect bawa order_id) — tak
  // bergantung webhook yang bisa saja tak sampai (mis. localhost tanpa tunnel).
  let justUpgraded = false;
  let syncError = false;
  if (sp.order_id) {
    const payment = await prisma.payment.findUnique({
      where: { orderId: sp.order_id },
      select: { userId: true },
    });
    if (payment?.userId === user.id) {
      try {
        justUpgraded = (await syncOrder(sp.order_id)) === "PAID";
      } catch {
        syncError = true;
      }
    }
  }

  const { tier, limits, planExpiresAt } = await getPlanState(user.id);
  const monitorCount = await prisma.monitor.count({ where: { userId: user.id } });
  const midtransReady = !!process.env.MIDTRANS_SERVER_KEY;
  const pendingCount = await prisma.payment.count({
    where: { userId: user.id, status: "PENDING" },
  });

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-10">
        <Link
          href="/dashboard"
          className="group inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-all hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          <svg className="h-4 w-4 transition-transform group-hover:-translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Kembali ke Dashboard
        </Link>
        <div className="mt-6 flex items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 dark:from-emerald-950 dark:to-emerald-900 dark:text-emerald-400">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <rect x="3" y="8" width="18" height="13" rx="2" />
              <path d="M3 10h18M7 15h.01M11 15h2" />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Paket &amp; Tagihan</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                {PLANS[tier].name}
              </span>
              {tier === "PRO" && planExpiresAt && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600 dark:text-slate-400">
                    Aktif sampai {planExpiresAt.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {justUpgraded && (
        <div className="mb-8 rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-5 dark:border-emerald-900/50 dark:from-emerald-950/50 dark:to-emerald-900/30">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <path d="M22 4 12 14.01l-3-3" />
              </svg>
            </div>
            <div>
              <p className="font-bold text-emerald-900 dark:text-emerald-100">Pembayaran Berhasil!</p>
              <p className="mt-0.5 text-sm text-emerald-800 dark:text-emerald-300">Kamu sekarang Pro! Nikmati semua fitur premium.</p>
            </div>
          </div>
        </div>
      )}
      {syncError && (
        <div className="mb-8 rounded-2xl border-2 border-amber-200 bg-amber-50 p-5 dark:border-amber-900/50 dark:bg-amber-900/30">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div>
              <p className="font-bold text-amber-900 dark:text-amber-100">Gagal Verifikasi</p>
              <p className="mt-0.5 text-sm text-amber-800 dark:text-amber-300">
                Gagal memeriksa status pembayaran. Coba tombol "Cek status pembayaran" di bawah.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PlanCard tier="FREE" current={tier === "FREE"} monitorCount={monitorCount} />
        <PlanCard tier="PRO" current={tier === "PRO"} monitorCount={monitorCount} />
      </div>

      <div className="card p-8">
        <div className="mb-6 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-600 dark:from-emerald-950 dark:to-emerald-900 dark:text-emerald-400">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">
              {tier === "PRO" ? "Perpanjang Paket Pro" : "Upgrade ke Pro"}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {formatIDR(PLANS.PRO.priceIDR)} untuk 30 hari. Bayar via QRIS/e-wallet (Midtrans).
              {tier === "PRO" && " Masa aktif ditambah dari sisa hari kamu."}
            </p>
          </div>
        </div>
        <UpgradeButton
          label={
            tier === "PRO"
              ? `Perpanjang Pro — ${formatIDR(PLANS.PRO.priceIDR)}`
              : `Upgrade ke Pro — ${formatIDR(PLANS.PRO.priceIDR)}`
          }
          disabled={!midtransReady}
          disabledReason={
            !midtransReady
              ? "Pembayaran belum aktif (MIDTRANS_SERVER_KEY belum diisi di server)."
              : undefined
          }
        />
        {pendingCount > 0 && (
          <div className="mt-6 border-t-2 border-slate-200 pt-6 dark:border-slate-800">
            <p className="mb-3 text-sm font-medium text-slate-600 dark:text-slate-400">
              Sudah bayar tapi status belum berubah?
            </p>
            <ConfirmButton />
          </div>
        )}
      </div>

      <div className="mt-8 rounded-2xl border-2 border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex items-start gap-3">
          <svg className="h-5 w-5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Batas paket berlaku saat menambah monitor: maksimal <b>{limits.maxMonitors} monitor</b>, interval minimal <b>{limits.minIntervalSec / 60} menit</b>.
          </p>
        </div>
      </div>
    </main>
  );
}
