import { NextResponse } from "next/server";
import { prisma } from "@api-monitor/db";
import { getSession } from "@/lib/session";
import { midtransConfigured } from "@/lib/midtrans";
import { syncOrder } from "@/lib/billing";

// Dipicu tombol "cek status pembayaran": sinkronkan pembayaran PENDING terakhir
// milik user dengan status di Midtrans.
export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!midtransConfigured()) {
    return NextResponse.json({ error: "Pembayaran belum dikonfigurasi." }, { status: 503 });
  }

  const payment = await prisma.payment.findFirst({
    where: { userId: session.user.id, status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });
  if (!payment) {
    return NextResponse.json({ upgraded: false, message: "Tidak ada pembayaran tertunda." });
  }

  try {
    const result = await syncOrder(payment.orderId);
    return NextResponse.json({ upgraded: result === "PAID", status: result });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal cek status." },
      { status: 502 },
    );
  }
}
