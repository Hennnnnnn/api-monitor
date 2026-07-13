# PRD — API Monitor

| | |
|---|---|
| **Produk** | API Monitor (nama kerja, placeholder) |
| **Versi dok** | 0.1 (draft) |
| **Tanggal** | 2026-07-13 |
| **Penulis** | Hendri |
| **Status** | Draft — MVP scoping |
| **Tipe** | Lean PRD (solo dev, side project) |

---

## 1. Executive Summary

API Monitor adalah SaaS monitoring uptime & API untuk developer: cek endpoint (website/API) secara berkala, dan kirim **notifikasi ke Telegram** saat endpoint down atau pulih. Berbeda dari kompetitor global (UptimeRobot, BetterStack, Checkly) yang notifikasinya berpusat di email/Slack, produk ini menyasar **developer & startup kecil Indonesia** dengan kanal notifikasi yang benar-benar mereka pantau tiap hari (Telegram dulu, WhatsApp menyusul), harga IDR, dan pembayaran lokal (QRIS/e-wallet).

Produk ini dibangun sebagai **side income solo-dev**. Karena itu, keputusan produk sengaja bias ke arah yang bisa divalidasi & dipasarkan 100% online (target audience-nya developer yang aktif di Twitter/X, Discord, Telegram) tanpa perlu penjualan tatap muka.

MVP fokus ke satu alur inti yang harus mulus: **daftar → tambah monitor → dapat notifikasi saat down**. Fitur lanjutan (grafik, status page publik, billing) ditunda sampai alur inti terbukti dipakai.

---

## 2. Problem Statement

Developer & tim kecil sering baru sadar API/website mereka down **setelah user komplain** — bukan dari sistem. Solusi yang ada punya beberapa friksi untuk segmen Indonesia:

- **Notifikasi ke email/Slack sering telat kebaca.** Developer Indonesia lebih responsif di Telegram/WhatsApp, tapi kanal ini jarang jadi warga kelas satu di tool global.
- **Onboarding & harga berorientasi global** (USD, kartu kredit), sedangkan UMKM tech/indie dev lokal lebih nyaman IDR + QRIS.
- **Tool enterprise terasa berat/over-featured** untuk yang cuma butuh "kabarin gua kalau endpoint mati".

**Akibatnya:** downtime terdeteksi lambat → user kabur, reputasi turun, revenue hilang.

---

## 3. Goals & Objectives

**Tujuan produk**
- Kurangi waktu deteksi downtime dari "pas user komplain" jadi **< 1 menit** setelah kejadian.
- Sediakan setup yang bisa dipakai dalam **< 3 menit** tanpa baca dokumentasi panjang.

**Tujuan bisnis (side income)**
- Validasi bahwa developer lokal mau pakai (dan akhirnya bayar) untuk monitoring berbasis Telegram/WA.
- Capai kondisi **ramen-profitable kecil** lewat langganan bulanan IDR, bukan pendanaan.

**Non-goals (fase ini)**
- Bukan APM/observability penuh (tracing, log aggregation, metrics infra).
- Bukan status page enterprise dengan SLA & multi-region probing.

---

## 4. Target Users / Personas

**Persona 1 — Indie Developer / Solo Founder ("Rizky")**
- Punya 1–5 project side/produk kecil (API, landing page, webhook).
- Pantau semua dari HP, aktif di Telegram & grup dev.
- Butuh: alert cepat, setup instan, gratis/murah. Sensitif harga USD.

**Persona 2 — Developer di Startup Kecil ("Sari")**
- Backend/fullstack di tim 3–15 orang, belum ada tim SRE/DevOps.
- Butuh: monitor endpoint produksi, alert ke channel tim (Telegram grup), riwayat incident sederhana untuk retro.

**Persona 3 (sekunder) — Freelancer/Agency**
- Kelola beberapa website/API milik klien.
- Butuh: satu dashboard multi-monitor, nanti status page yang bisa di-share ke klien.

---

## 5. User Stories & Requirements

### Epic A — Kelola Monitor (MVP)

**A1 — Tambah monitor**
> Sebagai developer, saya ingin menambahkan endpoint untuk dipantau, agar sistem otomatis mengeceknya berkala.

Acceptance Criteria:
- Bisa input: nama, URL, HTTP method (GET/HEAD/POST), interval (detik), expected status code.
- URL divalidasi (harus http/https valid); error ditampilkan jelas jika salah.
- Setelah simpan, monitor muncul di daftar dengan status awal `PENDING`.
- Interval minimum dibatasi (mis. 30 detik) agar tidak membebani.

**A2 — Lihat daftar & status monitor**
> Sebagai developer, saya ingin melihat semua monitor beserta status terkininya, agar tahu kondisi sistem sekilas.

Acceptance Criteria:
- Daftar menampilkan: nama, URL, status (`UP`/`DOWN`/`PENDING`/`PAUSED`), response time terakhir, waktu cek terakhir.
- Status diberi warna (hijau/merah/kuning) agar mudah discan.
- Halaman selalu menampilkan data terbaru (tidak butuh refresh manual berlebihan).

**A3 — Pause / hapus monitor** *(target MVP+)*
> Sebagai developer, saya ingin menjeda atau menghapus monitor, agar tidak dapat alert saat maintenance atau monitor sudah tidak relevan.

Acceptance Criteria:
- Pause menghentikan pengecekan tanpa menghapus riwayat; status jadi `PAUSED`.
- Hapus meminta konfirmasi; menghapus monitor beserta checks & incidents-nya.

### Epic B — Pengecekan & Deteksi (MVP)

**B1 — Pengecekan berkala otomatis**
> Sebagai sistem, saya mengecek tiap monitor sesuai intervalnya, agar downtime terdeteksi cepat.

Acceptance Criteria:
- Monitor dicek saat `(now - lastCheckedAt) >= intervalSec`.
- Tiap cek mencatat: ok/tidak, status code, response time (ms), error (jika ada), timestamp.
- Ada timeout per request (default 10 dtk); timeout dihitung sebagai gagal.
- Monitor `PAUSED` tidak dicek.

**B2 — Deteksi incident (transisi status)**
> Sebagai sistem, saya membuka incident saat monitor mulai down dan menutupnya saat pulih, agar ada riwayat downtime.

Acceptance Criteria:
- Saat `UP → DOWN`: buat `Incident` baru (dengan penyebab), catat waktu mulai.
- Saat `DOWN → UP`: tutup incident terbuka (isi `resolvedAt`).
- Status `PENDING` awal tidak memicu incident palsu.

### Epic C — Notifikasi (MVP)

**C1 — Notifikasi Telegram saat down/pulih**
> Sebagai developer, saya ingin dapat pesan Telegram saat endpoint down/pulih, agar bisa langsung bertindak.

Acceptance Criteria:
- Notifikasi dikirim **hanya saat transisi** status (down atau recovered), bukan tiap cek — tidak spam.
- Pesan memuat: nama monitor, URL, status (down/pulih), penyebab/response time.
- Bila token Telegram belum diset, sistem tetap jalan dan mencatat notif ke log (aman untuk dev).
- Notifikasi terkirim ke semua channel Telegram milik pemilik monitor.

**C2 — Kelola notification channel** *(target MVP+)*
> Sebagai developer, saya ingin menambah/menghapus tujuan notifikasi lewat UI, agar tidak perlu edit database manual.

Acceptance Criteria:
- Bisa menambah channel bertipe Telegram (chat id) dari dashboard.
- Ada cara verifikasi channel valid (mis. tombol "kirim tes").
- *(Saat ini channel dikelola via Prisma Studio — ini gap yang harus ditutup.)*

### Epic D — Akun & Auth *(MVP+)*

**D1 — Registrasi & login**
> Sebagai user, saya ingin punya akun sendiri, agar monitor saya terpisah dan aman.

Acceptance Criteria:
- Registrasi/login (email magic link atau email+password).
- Data monitor & channel ter-scope per user (multi-tenant).
- *(Saat ini masih 1 "demo user" hardcoded — WAJIB diganti sebelum rilis publik.)*

---

## 6. Success Metrics

Kerangka: **HEART** + funnel aktivasi ala **AARRR**.

**North Star:** jumlah **monitor aktif yang mengirim ≥1 notifikasi berguna per minggu** (proxy: produk benar-benar dipakai dan dipercaya untuk hal penting).

| Kategori | Metrik | Target awal |
|---|---|---|
| Activation | % user baru yang membuat ≥1 monitor dalam 24 jam | > 60% |
| Activation | % user yang menghubungkan ≥1 channel notifikasi | > 40% |
| Engagement | Rata-rata monitor aktif per user | ≥ 3 |
| Retention | % user yang masih punya monitor aktif setelah 4 minggu | > 30% |
| Task success | Waktu deteksi downtime (kejadian → notif terkirim) | < 60 detik |
| Reliability | Akurasi alert (bukan false positive) | > 98% |
| Revenue (nanti) | % user aktif yang upgrade ke paid | > 3% |

---

## 7. Scope

**In-scope (MVP)**
- CRUD monitor (min: create, list; pause/delete = MVP+).
- Pengecekan HTTP berkala (status code + response time) dengan timeout.
- Deteksi incident (open/close) berbasis transisi status.
- Notifikasi Telegram saat down/pulih.
- Dashboard daftar monitor dengan status realtime-ish.

**In-scope (MVP+ / fast-follow)**
- Auth beneran (multi-tenant).
- UI kelola notification channel + tombol tes.
- Pause/hapus monitor dari UI.
- Halaman detail monitor + grafik uptime & response time.

**Out-of-scope (fase ini)**
- Notifikasi WhatsApp (menyusul; butuh gateway berbayar/WA Business API).
- Billing/langganan (Midtrans/Xendit, IDR + QRIS).
- Status page publik yang bisa di-share.
- Probing multi-region, SSL expiry, keyword/content check, cron/heartbeat monitoring.
- APM/tracing/log aggregation.
- Tim/organisasi & role-based access.

---

## 8. Technical Considerations

**Arsitektur:** monorepo pnpm.
- `apps/web` — Next.js 15 (App Router) + Tailwind v4: landing, dashboard, API routes.
- `apps/worker` — Node scheduler proses-panjang: self-loop (bukan node-cron) yang tiap tick mencari monitor jatuh tempo lalu mengeceknya paralel; pakai `fetch` native + `AbortController` untuk timeout.
- `packages/db` — Prisma + PostgreSQL, dipakai bersama web & worker.

**Model data inti:** `User → Monitor → Check` (log per ping) + `Incident` (periode down) + `NotificationChannel`.

**Konfigurasi:** satu `.env` di root (web load via dotenv di `next.config`, worker via `--env-file`, prisma via dotenv-cli).

**Dependencies eksternal:** PostgreSQL (Supabase/Neon), Telegram Bot API. Nanti: gateway WhatsApp, Midtrans/Xendit.

**Deploy (rencana):** web → Vercel; worker → Railway/Fly.io/VPS (butuh proses nyala terus, bukan serverless murni); DB → Supabase/Neon.

**Skalabilitas:** scheduling single-loop cukup untuk skala awal. Bila monitor mencapai ribuan, pindah ke queue (BullMQ + Redis/Upstash) agar tidak nge-block dan bisa horizontal-scale worker.

**Keamanan/privasi:** URL & (nanti) header/secret yang dipantau harus dianggap sensitif; enkripsi at-rest untuk field sensitif saat auth & multi-tenant aktif. Rate-limit pembuatan monitor untuk cegah abuse (SSRF ke internal address perlu di-block — validasi/deny private IP ranges).

---

## 9. Design & UX Requirements

- **Prinsip:** cepat dipahami, minim teks, status berbasis warna (hijau/merah/kuning) agar bisa discan sekilas.
- **Mobile-first:** target user sering cek dari HP; dashboard harus enak di layar kecil.
- **Dark mode** didukung (sudah ada dukungan `prefers-color-scheme`).
- **Empty state** yang mengarahkan: kalau belum ada monitor, dorong buat monitor pertama.
- **Feedback jelas** saat submit form (loading, sukses, error validasi).
- **Aksesibilitas:** kontras warna memadai; status jangan hanya dibedakan warna (sertakan label teks `UP`/`DOWN`).

---

## 10. Timeline & Milestones

Estimasi solo-dev, part-time (indikatif, bukan komitmen).

| Fase | Isi | Perkiraan |
|---|---|---|
| **M0 — Scaffold** ✅ | Monorepo, schema, worker loop, dashboard dasar, notif Telegram | Selesai |
| **M1 — MVP usable** | Auth beneran, UI kelola channel + tes, pause/hapus monitor | ~1–2 minggu |
| **M2 — Insight** | Halaman detail monitor, grafik uptime & response time, ringkasan incident | ~1–2 minggu |
| **M3 — Monetisasi** | Paket free/paid, billing Midtrans/Xendit (IDR+QRIS), batas kuota per paket | ~2 minggu |
| **M4 — Diferensiasi** | Notifikasi WhatsApp, status page publik | ~2–3 minggu |

---

## 11. Risks & Mitigation

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Pasar monitoring sudah ramai (free tier gede) | Susah menang | Fokus diferensiasi lokal: Telegram/WA + IDR/QRIS + UX ringan; jangan bersaing fitur head-to-head |
| Founder belum punya network & enggan validasi tatap muka | Salah bikin fitur | Validasi 100% online: baca review kompetitor, lurking komunitas dev, share di Twitter/Discord/Indie Hackers |
| False positive alert | Hilang kepercayaan (fatal untuk tool alert) | Retry sebelum tandai down, timeout wajar, tampilkan penyebab; ukur akurasi alert |
| Abuse / SSRF (monitor diarahkan ke IP internal) | Keamanan | Block private IP ranges, rate-limit, batas jumlah monitor |
| Worker harus nyala terus (biaya & ops) | Downtime worker = blind spot | Host di platform proses-panjang; nanti health-check untuk worker sendiri |
| Biaya gateway WhatsApp | Margin tipis | Telegram dulu (gratis); WA hanya untuk paket berbayar |

---

## 12. Dependencies & Assumptions

**Dependencies**
- PostgreSQL terkelola (Supabase/Neon).
- Telegram Bot API (via @BotFather).
- Platform hosting worker proses-panjang.

**Assumptions**
- Developer lokal lebih responsif ke Telegram/WA dibanding email. *(perlu divalidasi)*
- Ada kemauan bayar bulanan dalam IDR untuk monitoring yang "tinggal pasang lupa". *(perlu divalidasi)*
- Interval cek 1–5 menit cukup untuk mayoritas use case awal.

---

## 13. Open Questions

1. Model harga: berapa monitor & interval tercepat di paket free vs paid? Batas yang menarik tapi tetap "mancing" upgrade?
2. Verifikasi channel Telegram: pakai deep-link `/start` bot + auto-capture chat id, atau input manual chat id?
3. Perlu retry berapa kali sebelum tandai `DOWN` untuk tekan false positive?
4. Prioritas fast-follow setelah auth: grafik detail dulu, atau status page publik dulu (untuk daya tarik freelancer/agency)?
5. Butuh region probing selain Indonesia sejak awal, atau single-region cukup untuk validasi?
6. Retensi data `Check`: berapa lama disimpan sebelum di-rollup/agregasi (hemat storage)?
