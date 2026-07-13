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

Buka `http://localhost:3000/dashboard`, tambah monitor (mis. `https://example.com` interval 30 detik), lalu lihat worker mulai nge-ping di terminal.

## Notifikasi Telegram (opsional)

1. Chat [@BotFather](https://t.me/BotFather) → `/newbot` → salin token ke `TELEGRAM_BOT_TOKEN` di `.env`.
2. Chat bot kamu sekali, lalu ambil chat id kamu (mis. lewat [@userinfobot](https://t.me/userinfobot)).
3. Untuk sekarang, masukkan chat id sebagai `NotificationChannel` lewat Prisma Studio (`pnpm db:studio`) — tipe `TELEGRAM`, target = chat id. (UI buat ini belum dibuat.)

Kalau token kosong, worker cuma nge-log notif ke console — aman buat development.

## Scripts

| Command | Fungsi |
|---|---|
| `pnpm dev` | Jalanin web + worker paralel |
| `pnpm web` / `pnpm worker` | Jalanin salah satu |
| `pnpm db:push` | Sinkronkan schema ke DB (dev cepat, tanpa migration file) |
| `pnpm db:migrate` | Bikin migration file (untuk produksi) |
| `pnpm db:studio` | GUI lihat/edit data |

## Yang belum ada (roadmap dekat)

- **Auth beneran** — sekarang masih 1 "demo user" hardcoded (`apps/web/lib/auth.ts`).
- **UI kelola notification channel** (sekarang lewat Prisma Studio).
- Halaman detail monitor + grafik uptime/response time.
- Pause/hapus monitor dari UI.
- Status page publik yang bisa di-share.
- Notifikasi WhatsApp + billing (Midtrans/Xendit, IDR + QRIS).
- Pindahin scheduling dari single-loop ke queue (BullMQ + Redis) kalau monitor udah banyak.

## Deploy (nanti)

- **web** → Vercel.
- **worker** → butuh proses yang nyala terus: Railway / Fly.io / VPS kecil (jangan serverless).
- **db** → Supabase / Neon.
