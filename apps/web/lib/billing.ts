import { prisma } from "@api-monitor/db";
import { PRO_DURATION_DAYS } from "./plans";
import { getTransactionStatus } from "./midtrans";

export type ActivateResult = "PAID" | "PENDING" | "FAILED" | "EXPIRED" | "NOT_FOUND";

// Aktivasi plan berdasar status transaksi. Idempotent (PAID tak diproses ulang).
// Dipakai baik oleh webhook maupun sinkronisasi manual/on-return.
export async function activateFromStatus(
  orderId: string,
  transactionStatus: string | undefined,
  fraudStatus?: string,
): Promise<ActivateResult> {
  const payment = await prisma.payment.findUnique({ where: { orderId } });
  if (!payment) return "NOT_FOUND";
  if (payment.status === "PAID") return "PAID";

  const fraudOk = !fraudStatus || fraudStatus === "accept";
  const paid =
    (transactionStatus === "settlement" || transactionStatus === "capture") && fraudOk;

  if (paid) {
    const now = new Date();
    const user = await prisma.user.findUnique({
      where: { id: payment.userId },
      select: { planExpiresAt: true },
    });
    // Perpanjang dari sisa masa aktif kalau masih PRO, kalau tidak dari sekarang.
    const base =
      user?.planExpiresAt && user.planExpiresAt > now ? user.planExpiresAt : now;
    const expiresAt = new Date(base.getTime() + PRO_DURATION_DAYS * 24 * 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: "PAID", paidAt: now },
      }),
      prisma.user.update({
        where: { id: payment.userId },
        data: { plan: "PRO", planExpiresAt: expiresAt },
      }),
    ]);
    return "PAID";
  }

  if (transactionStatus === "expire") {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: "EXPIRED" } });
    return "EXPIRED";
  }
  if (transactionStatus === "cancel" || transactionStatus === "deny") {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    return "FAILED";
  }
  return "PENDING";
}

// Tanya status ke Midtrans lalu aktivasi. Aman dipanggil berkali-kali.
export async function syncOrder(orderId: string): Promise<ActivateResult> {
  const st = await getTransactionStatus(orderId);
  return activateFromStatus(orderId, st.transaction_status, st.fraud_status);
}
