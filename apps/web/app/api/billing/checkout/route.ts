import { NextResponse } from "next/server";
import { prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";
import { PLANS } from "@/lib/plans";
import { createSnapTransaction, midtransConfigured } from "@/lib/midtrans";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!midtransConfigured()) {
    return NextResponse.json(
      { error: "Pembayaran belum dikonfigurasi (MIDTRANS_SERVER_KEY kosong)." },
      { status: 503 },
    );
  }

  const amount = PLANS.PRO.priceIDR;
  const orderId = `PRO-${session.user.id.slice(0, 8)}-${Date.now()}`;

  await prisma.payment.create({
    data: { userId: session.user.id, orderId, amount, plan: "PRO", status: "PENDING" },
  });

  const base = process.env.BETTER_AUTH_URL ?? "";
  try {
    const { redirectUrl } = await createSnapTransaction({
      orderId,
      amount,
      itemName: "API Monitor Pro (30 hari)",
      customer: { name: session.user.name, email: session.user.email },
      finishUrl: `${base}/billing?status=finish`,
    });
    return NextResponse.json({ redirectUrl });
  } catch (e) {
    await prisma.payment.update({
      where: { orderId },
      data: { status: "FAILED" },
    });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal membuat transaksi." },
      { status: 502 },
    );
  }
}
