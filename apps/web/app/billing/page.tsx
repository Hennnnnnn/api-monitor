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
  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border p-5 transition-all ${
        current
          ? "border-indigo-500 bg-indigo-50/50 shadow-sm shadow-indigo-500/10 dark:border-indigo-500/60 dark:bg-indigo-950/20"
          : "border-neutral-200 bg-white/60 dark:border-neutral-800 dark:bg-neutral-900/40"
      }`}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{p.name}</h3>
        {current && (
          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-medium text-white">
            Paket kamu
          </span>
        )}
      </div>
      <div className="text-2xl font-bold">
        {p.priceIDR === 0 ? "Gratis" : formatIDR(p.priceIDR)}
        {p.priceIDR > 0 && (
          <span className="text-sm font-normal text-neutral-500">/bulan</span>
        )}
      </div>
      <ul className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-400">
        <li>
          Hingga {p.maxMonitors} monitor
          {tier === "FREE" && current && ` (dipakai ${monitorCount})`}
        </li>
        <li>Interval cek minimal {p.minIntervalSec / 60} menit</li>
        <li>Notifikasi Telegram</li>
        <li>Status page publik</li>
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
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8">
        <Link href="/dashboard" className="text-sm text-neutral-500 hover:underline">
          ← Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Paket &amp; Tagihan</h1>
        <p className="text-sm text-neutral-500">
          Paket saat ini: <b>{PLANS[tier].name}</b>
          {tier === "PRO" &&
            planExpiresAt &&
            ` · aktif sampai ${planExpiresAt.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}`}
        </p>
      </header>

      {justUpgraded && (
        <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
          ✓ Pembayaran berhasil — kamu sekarang Pro!
        </div>
      )}
      {syncError && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300">
          Gagal memeriksa status pembayaran. Coba tombol “Cek status pembayaran”
          di bawah.
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <PlanCard tier="FREE" current={tier === "FREE"} monitorCount={monitorCount} />
        <PlanCard tier="PRO" current={tier === "PRO"} monitorCount={monitorCount} />
      </div>

      <div className="card p-6">
        <h2 className="mb-1 font-semibold">
          {tier === "PRO" ? "Perpanjang Pro" : "Upgrade ke Pro"}
        </h2>
        <p className="mb-4 text-sm text-neutral-500">
          {formatIDR(PLANS.PRO.priceIDR)} untuk 30 hari. Bayar via QRIS/e-wallet
          (Midtrans). {tier === "PRO" && "Masa aktif ditambah dari sisa hari kamu."}
        </p>
        <UpgradeButton
          label={
            tier === "PRO"
              ? `Perpanjang — ${formatIDR(PLANS.PRO.priceIDR)}`
              : `Bayar ${formatIDR(PLANS.PRO.priceIDR)} & jadi Pro`
          }
          disabled={!midtransReady}
          disabledReason={
            !midtransReady
              ? "Pembayaran belum aktif (MIDTRANS_SERVER_KEY belum diisi di server)."
              : undefined
          }
        />
        {pendingCount > 0 && (
          <div className="mt-4 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <p className="mb-2 text-xs text-neutral-500">
              Sudah bayar tapi status belum berubah?
            </p>
            <ConfirmButton />
          </div>
        )}
      </div>

      <p className="mt-6 text-xs text-neutral-400">
        Batas paket berlaku saat menambah monitor: maksimal {limits.maxMonitors}{" "}
        monitor, interval minimal {limits.minIntervalSec / 60} menit.
      </p>
    </main>
  );
}
