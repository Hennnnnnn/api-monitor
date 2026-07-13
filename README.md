# API Monitor

Monitoring uptime & API untuk developer — cek status/response time endpoint secara berkala, dan kirim notifikasi ke **Telegram** saat down/pulih. MVP solo-project, target awal komunitas dev Indonesia.

> Nama `api-monitor` masih placeholder — ganti bebas nanti (di `package.json` tiap workspace + folder).

## Arsitektur

Monorepo pnpm dengan 3 bagian:

```
api-monitor/
├── apps/
│   ├── web/      → Next.js (App Router): landing + dashboard + API routes
│   └── worker/   → Node scheduler: ping endpoint tiap interval, catat hasil, kirim notif
└── packages/
    └── db/       → Prisma schema + client (dipakai bareng web & worker)
```

- **web** dan **worker** sama-sama baca satu Postgres lewat `packages/db`.
- **worker** jalan sebagai proses terpisah yang nyala terus (bukan serverless).
- Notifikasi MVP: **Telegram** (gratis). WhatsApp menyusul (Fonnte/Wablas/WA Business API — berbayar).

## Model data (inti)

`User` → punya banyak `Monitor` → tiap ping tercatat di `Check` → periode down tercatat di `Incident`. Tujuan notif ada di `NotificationChannel`. Detail: `packages/db/prisma/schema.prisma`.

## Setup

Butuh: Node ≥ 20, pnpm, dan satu database PostgreSQL (lokal, atau gratisan [Supabase](https://supabase.com) / [Neon](https://neon.tech)).

```bash
# 1. Install semua dependency
pnpm install

# 2. Siapkan env (isi DATABASE_URL, dan TELEGRAM_BOT_TOKEN kalau mau tes notif)
cp .env.example .env

# 3. Generate Prisma client + bikin tabel di database
pnpm db:generate
pnpm db:push

# 4a. Jalanin web + worker sekaligus
pnpm dev

# 4b. atau pisah di dua terminal
pnpm web       # http://localhost:3000
pnpm worker
```

Buka `http://localhost:3000/login`, daftar akun, lalu tambah monitor (mis. `https://example.com` interval 30 detik) di `/dashboard` dan lihat worker mulai nge-ping di terminal.

## Auth

Pakai [Better Auth](https://better-auth.com) (self-host, data user di Postgres yang sama). Metode: **email + password** dan **Google OAuth**.

- Isi `BETTER_AUTH_SECRET` (generate: `openssl rand -hex 32`) dan `BETTER_AUTH_URL` di `.env`.
- Email+password langsung jalan tanpa setup tambahan.
- Google OAuth opsional: bikin credentials di [Google Cloud Console](https://console.cloud.google.com/apis/credentials), isi `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`, lalu set `NEXT_PUBLIC_GOOGLE_ENABLED="true"`. Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`.
- **Verifikasi email wajib** untuk signup email+password (`requireEmailVerification`). **Reset password** via `/forgot-password`. Email dikirim via Resend kalau `RESEND_API_KEY` diisi (gratis di [resend.com](https://resend.com)); kalau kosong, link di-log ke console server (mode dev).

`/dashboard` dan API `/api/monitors` wajib login; data monitor ter-scope per akun.

## Notifikasi Telegram (opsional)

1. Chat [@BotFather](https://t.me/BotFather) → `/newbot` → salin token ke `TELEGRAM_BOT_TOKEN` di `.env`.
2. Chat bot kamu sekali (`/start`), lalu ambil chat id kamu (mis. lewat [@userinfobot](https://t.me/userinfobot)).
3. Buka halaman **Notifikasi** di app (`/notifications`), tempel chat id, klik **Tambah**, lalu **Tes** untuk memastikan bot bisa mengirim ke kamu.

Kalau token kosong, worker cuma nge-log notif ke console — aman buat development.

## Scripts

| Command | Fungsi |
|---|---|
| `pnpm dev` | Jalanin web + worker paralel |
| `pnpm web` / `pnpm worker` | Jalanin salah satu |
| `pnpm db:push` | Sinkronkan schema ke DB (dev cepat, tanpa migration file) |
| `pnpm db:migrate` | Bikin migration file (untuk produksi) |
| `pnpm db:studio` | GUI lihat/edit data |

## Billing (Midtrans)

Paket **Free** (3 monitor, interval min 5 mnt) & **Pro** (Rp49rb/30 hari, 30 monitor, interval min 1 mnt). Model bayar-per-periode via QRIS/e-wallet (Snap), bukan auto-debit.

- Isi `MIDTRANS_SERVER_KEY` + `MIDTRANS_CLIENT_KEY` (sandbox dulu) di `.env`. `MIDTRANS_IS_PRODUCTION="false"` untuk sandbox.
- Set **Payment Notification URL** di dashboard Midtrans ke `<BETTER_AUTH_URL>/api/billing/webhook`. Untuk dev, ekspos localhost pakai tunnel (mis. ngrok) dan pakai URL itu.
- Alur: `/billing` → Upgrade → Snap → plan jadi PRO 30 hari. Aktivasi lewat **dua jalur** (biar tak nyangkut kalau webhook telat/tak sampai): (1) webhook `settlement`/`capture` dengan signature diverifikasi, dan (2) **sync saat user balik** ke `/billing?order_id=...` — app query status transaksi langsung ke Midtrans. Ada juga tombol "Cek status pembayaran" (`/api/billing/confirm`) sebagai fallback manual. Semua idempotent. Plan efektif dihitung saat baca (cek expiry), tak perlu cron downgrade.
- Untuk dev **tanpa tunnel**, jalur sync-on-return sudah cukup mengaktifkan PRO tanpa webhook.
- Batas paket ditegakkan saat menambah monitor (jumlah & interval minimum).

## Yang belum ada (roadmap dekat)

- Notifikasi WhatsApp (butuh gateway berbayar: Fonnte/Wablas/WA Business API).
- Pindahin scheduling dari single-loop ke queue (BullMQ + Redis) kalau monitor udah banyak.

## Deploy (nanti)

- **web** → Vercel.
- **worker** → butuh proses yang nyala terus: Railway / Fly.io / VPS kecil (jangan serverless).
- **db** → Supabase / Neon.
