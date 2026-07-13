type Mail = { to: string; subject: string; html: string };

// Kirim email via Resend kalau RESEND_API_KEY diisi; kalau tidak, log link ke
// console (mode dev — bisa tes verifikasi/reset tanpa daftar email service).
export async function sendEmail(mail: Mail): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "API Monitor <onboarding@resend.dev>";

  if (!key) {
    const link = mail.html.match(/https?:\/\/[^\s"']+/)?.[0];
    console.log("\n[email] RESEND_API_KEY kosong — mode dev (tidak terkirim).");
    console.log(`  To: ${mail.to}`);
    console.log(`  Subject: ${mail.subject}`);
    if (link) console.log(`  Link: ${link}\n`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: mail.to, subject: mail.subject, html: mail.html }),
  });
  if (!res.ok) {
    console.error(`[email] Resend gagal ${res.status}:`, await res.text());
  }
}

export function linkEmailHtml(heading: string, body: string, url: string, cta: string): string {
  return `
  <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px">
    <h2 style="margin:0 0 8px">${heading}</h2>
    <p style="color:#555;margin:0 0 20px">${body}</p>
    <a href="${url}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:600">${cta}</a>
    <p style="color:#999;font-size:12px;margin-top:20px">Kalau tombol tidak jalan, buka link ini:<br>${url}</p>
  </div>`;
}
