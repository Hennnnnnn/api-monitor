// Helper kirim pesan Telegram dari sisi web (dipakai buat tombol "tes channel").
// Worker punya versi sendiri di apps/worker; nanti bisa diekstrak ke shared package.
export async function sendTelegram(
  chatId: string,
  text: string,
): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return {
      ok: false,
      error: "TELEGRAM_BOT_TOKEN belum diset di server (.env).",
    };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
      },
    );
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as
        | { description?: string }
        | null;
      return {
        ok: false,
        error: body?.description ?? `Telegram error ${res.status}`,
      };
    }
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Gagal menghubungi Telegram.",
    };
  }
}
