// Definisi paket (konstanta murni, aman diimport client & server).
export type PlanTier = "FREE" | "PRO";

export const PLANS: Record<
  PlanTier,
  { name: string; maxMonitors: number; minIntervalSec: number; priceIDR: number }
> = {
  FREE: { name: "Free", maxMonitors: 3, minIntervalSec: 300, priceIDR: 0 },
  PRO: { name: "Pro", maxMonitors: 30, minIntervalSec: 60, priceIDR: 49000 },
};

export const PRO_DURATION_DAYS = 30;

export function formatIDR(n: number): string {
  return "Rp" + n.toLocaleString("id-ID");
}
