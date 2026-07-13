import { createHash } from "node:crypto";

const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
const SNAP_BASE = isProd
  ? "https://app.midtrans.com"
  : "https://app.sandbox.midtrans.com";
// Status API beda host dari Snap (api.* bukan app.*).
const API_BASE = isProd
  ? "https://api.midtrans.com"
  : "https://api.sandbox.midtrans.com";

export function midtransConfigured(): boolean {
  return !!process.env.MIDTRANS_SERVER_KEY;
}

// Query status transaksi ke Midtrans (otoritatif; dipakai saat user balik dari
// pembayaran atau tombol "cek status", biar tak bergantung pada webhook saja).
export async function getTransactionStatus(orderId: string): Promise<{
  transaction_status?: string;
  fraud_status?: string;
  status_code?: string;
}> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new Error("MIDTRANS_SERVER_KEY belum diset.");
  const auth = Buffer.from(`${serverKey}:`).toString("base64");
  const res = await fetch(`${API_BASE}/v2/${orderId}/status`, {
    headers: { Accept: "application/json", Authorization: `Basic ${auth}` },
  });
  if (!res.ok) {
    throw new Error(`Midtrans status error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export async function createSnapTransaction(params: {
  orderId: string;
  amount: number;
  itemName: string;
  customer: { name: string; email: string };
  finishUrl: string;
}): Promise<{ token: string; redirectUrl: string }> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new Error("MIDTRANS_SERVER_KEY belum diset.");

  const auth = Buffer.from(`${serverKey}:`).toString("base64");
  const res = await fetch(`${SNAP_BASE}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      transaction_details: { order_id: params.orderId, gross_amount: params.amount },
      item_details: [
        { id: "pro", price: params.amount, quantity: 1, name: params.itemName },
      ],
      customer_details: {
        first_name: params.customer.name,
        email: params.customer.email,
      },
      callbacks: { finish: params.finishUrl },
    }),
  });

  if (!res.ok) {
    throw new Error(`Midtrans error ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { token: string; redirect_url: string };
  return { token: data.token, redirectUrl: data.redirect_url };
}

// Verifikasi signature webhook: sha512(order_id + status_code + gross_amount + serverKey).
export function verifyNotificationSignature(n: {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return false;
  const expected = createHash("sha512")
    .update(n.order_id + n.status_code + n.gross_amount + serverKey)
    .digest("hex");
  return expected === n.signature_key;
}
