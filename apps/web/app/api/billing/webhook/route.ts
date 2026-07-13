import { NextResponse } from "next/server";
import { verifyNotificationSignature } from "@/lib/midtrans";
import { activateFromStatus } from "@/lib/billing";

// Dipanggil server-to-server oleh Midtrans (bukan browser) — tanpa auth,
// tapi WAJIB verifikasi signature.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    order_id?: string;
    status_code?: string;
    gross_amount?: string;
    signature_key?: string;
    transaction_status?: string;
    fraud_status?: string;
  } | null;

  if (!body?.order_id || !body.status_code || !body.gross_amount || !body.signature_key) {
    return NextResponse.json({ error: "Payload tidak lengkap." }, { status: 400 });
  }
  if (
    !verifyNotificationSignature({
      order_id: body.order_id,
      status_code: body.status_code,
      gross_amount: body.gross_amount,
      signature_key: body.signature_key,
    })
  ) {
    return NextResponse.json({ error: "Signature tidak valid." }, { status: 401 });
  }

  const result = await activateFromStatus(
    body.order_id,
    body.transaction_status,
    body.fraud_status,
  );
  if (result === "NOT_FOUND") {
    return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, status: result });
}
