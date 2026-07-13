import { prisma } from "@api-monitor/db";

// STUB AUTH — untuk MVP masih pakai satu "demo user".
// TODO: ganti dengan auth beneran (NextAuth / Clerk / Better Auth) sebelum rilis.
export async function getCurrentUser() {
  const email = "demo@apimonitor.local";
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Demo User" },
  });
}
