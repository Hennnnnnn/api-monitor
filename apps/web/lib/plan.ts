import { prisma } from "@api-monitor/db";
import { PLANS, type PlanTier } from "./plans";

// PRO hanya efektif kalau belum kedaluwarsa; kalau lewat, jatuh ke FREE.
export function effectivePlan(u: {
  plan: string;
  planExpiresAt: Date | null;
}): PlanTier {
  if (u.plan === "PRO" && u.planExpiresAt && u.planExpiresAt.getTime() > Date.now()) {
    return "PRO";
  }
  return "FREE";
}

export async function getPlanState(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, planExpiresAt: true },
  });
  const tier: PlanTier = user ? effectivePlan(user) : "FREE";
  return { tier, limits: PLANS[tier], planExpiresAt: user?.planExpiresAt ?? null };
}
