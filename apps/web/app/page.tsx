import Link from "next/link";
import { FadeIn, Reveal } from "@/components/motion";
import { PLANS, formatIDR } from "@/lib/plans";

const features = [
  {
    title: "Monitoring 24/7",
    body: "Endpoint kamu dicek otomatis tiap menit — up/down, status code, dan SSL. Kamu tidur, sistem yang jaga.",
    icon: "M3 12h4l3 8 4-16 3 8h4",
  },
  {
    title: "Alert ke Telegram, instan",
    body: "Bukan email yang jarang kebuka. Begitu down, notifikasi masuk ke Telegram dalam hitungan detik.",
    icon: "M22 2 11 13 M22 2l-7 20-4-9-9-4 20-7z",
  },
  {
    title: "Response time & grafik",
    body: "Lihat tren performa dan riwayat incident. Tahu kapan API mulai melambat sebelum jadi masalah.",
    icon: "M3 3v18h18 M7 14l4-4 3 3 5-6",
  },
  {
    title: "Deteksi incident otomatis",
    body: "Setiap periode down tercatat rapi: kapan mulai, kapan pulih, berapa lama. Enak buat retro.",
    icon: "M12 9v4 M12 17h.01 M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z",
  },
  {
    title: "Status page publik",
    body: "Halaman status yang bisa kamu share ke user atau klien. Transparansi tanpa ribet bikin sendiri.",
    icon: "M2 3h20v14H2z M8 21h8 M12 17v4",
  },
  {
    title: "Harga IDR, bayar QRIS",
    body: "Dibuat untuk developer & bisnis Indonesia. Langganan Rupiah, bayar lewat QRIS/e-wallet lewat Midtrans.",
    icon: "M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  },
];

const steps = [
  { n: "1", title: "Daftar", body: "Bikin akun pakai email atau Google. Gratis, tanpa kartu kredit." },
  { n: "2", title: "Tambah endpoint", body: "Tempel URL API/website, atur interval. Selesai dalam semenit." },
  { n: "3", title: "Duduk manis", body: "Kami cek terus-menerus. Kamu cuma dikabarin kalau ada yang salah." },
];

const faqs = [
  {
    q: "Bedanya apa sama UptimeRobot / BetterStack?",
    a: "Fokus ke developer Indonesia: notifikasi utama lewat Telegram (WhatsApp menyusul), harga Rupiah, bayar QRIS. Ringan dan langsung ke intinya — tanpa fitur enterprise yang gak kamu butuh.",
  },
  {
    q: "Perlu install atau pasang kode?",
    a: "Nggak. Cukup daftar dan masukin URL yang mau dipantau. Monitoring jalan dari sisi kami, bukan dari server kamu.",
  },
  {
    q: "Gimana cara bayarnya? Ada auto-debit?",
    a: "Bayar per 30 hari lewat QRIS/e-wallet (Midtrans). Bukan auto-debit — kamu yang kontrol kapan mau perpanjang.",
  },
  {
    q: "Kalau cuma butuh sedikit monitor?",
    a: `Paket Free cukup: sampai ${PLANS.FREE.maxMonitors} monitor, gratis selamanya. Upgrade ke Pro kalau butuh lebih.`,
  },
];

function Nav() {
  return (
    <nav className="sticky top-0 z-40 border-b border-neutral-200/60 bg-neutral-50/80 backdrop-blur-lg dark:border-neutral-800/60 dark:bg-neutral-950/80">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow-sm shadow-indigo-500/30">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h4l3 8 4-16 3 8h4" />
            </svg>
          </span>
          <span className="font-bold tracking-tight">API Monitor</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="nav-link">Masuk</Link>
          <Link href="/login" className="btn-primary !px-4 !py-2 text-sm">Coba gratis</Link>
        </div>
      </div>
    </nav>
  );
}

function HeroVisual() {
  const rows = [
    { name: "API Produksi", status: "Up", ms: "142 ms", up: true },
    { name: "Checkout Service", status: "Up", ms: "89 ms", up: true },
    { name: "Webhook Handler", status: "Down", ms: "timeout", up: false },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-semibold">Monitor kamu</span>
          <span className="text-xs text-neutral-400">baru saja</span>
        </div>
        <div className="flex flex-col gap-2.5">
          {rows.map((r) => (
            <div key={r.name} className="flex items-center justify-between rounded-xl border border-neutral-200/70 bg-white/60 p-3 dark:border-neutral-800 dark:bg-neutral-900/40">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2 w-2">
                  {r.up && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${r.up ? "bg-emerald-500" : "bg-red-500"}`} />
                </span>
                <span className="text-sm font-medium">{r.name}</span>
              </div>
              <span className={`text-xs tabular-nums ${r.up ? "text-neutral-400" : "text-red-500"}`}>{r.ms}</span>
            </div>
          ))}
        </div>
      </div>
      {/* Telegram alert bubble */}
      <div className="absolute -bottom-6 -right-3 w-56 rotate-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-xl dark:border-neutral-700 dark:bg-neutral-800">
        <div className="flex items-start gap-2">
          <span className="text-lg">🔴</span>
          <div>
            <p className="text-xs font-semibold">Webhook Handler — DOWN</p>
            <p className="text-[11px] text-neutral-500">Timeout ( &gt; 10000ms ) · via Telegram</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div>
      <Nav />

      {/* HERO */}
      <section className="mx-auto max-w-5xl px-6 pb-24 pt-16 sm:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
                </span>
                Uptime monitoring untuk developer Indonesia
              </span>
            </FadeIn>
            <FadeIn delay={0.08}>
              <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Tau duluan pas API kamu{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">
                  down
                </span>
                .
              </h1>
            </FadeIn>
            <FadeIn delay={0.16}>
              <p className="mt-5 max-w-md text-lg text-neutral-600 dark:text-neutral-400">
                Berhenti tahu dari komplain user. Pantau uptime & response time
                endpoint kamu, dan dapat alert Telegram dalam hitungan detik saat
                ada yang bermasalah.
              </p>
            </FadeIn>
            <FadeIn delay={0.24}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/login" className="btn-primary">Mulai gratis →</Link>
                <Link href="#harga" className="btn-secondary">Lihat harga</Link>
              </div>
              <p className="mt-3 text-xs text-neutral-400">
                Gratis untuk {PLANS.FREE.maxMonitors} monitor · tanpa kartu kredit
              </p>
            </FadeIn>
          </div>

          <FadeIn delay={0.2}>
            <HeroVisual />
          </FadeIn>
        </div>
      </section>

      {/* PROBLEM */}
      <section className="border-y border-neutral-200/60 bg-white/40 py-20 dark:border-neutral-800/60 dark:bg-neutral-900/20">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <Reveal>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Downtime yang gak ketahuan itu mahal.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-neutral-600 dark:text-neutral-400">
              API mati jam 2 pagi. Kamu baru sadar besok pagi pas user komplain —
              atau lebih parah, mereka diam-diam pergi. Tiap menit down = penjualan
              hilang dan reputasi turun.
            </p>
          </Reveal>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-5xl px-6 py-24">
        <Reveal className="mb-14 text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Semua yang kamu butuh buat tenang
          </h2>
          <p className="mt-3 text-neutral-600 dark:text-neutral-400">
            Simpel, tapi lengkap. Fokus ke yang penting.
          </p>
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 0.08}>
              <div className="card card-hover h-full p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={f.icon} />
                  </svg>
                </span>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-neutral-200/60 bg-white/40 py-24 dark:border-neutral-800/60 dark:bg-neutral-900/20">
        <div className="mx-auto max-w-5xl px-6">
          <Reveal className="mb-14 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Mulai dalam 3 langkah</h2>
            <p className="mt-3 text-neutral-600 dark:text-neutral-400">Gak perlu install apa-apa.</p>
          </Reveal>
          <div className="grid gap-8 sm:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.1} className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-500 text-lg font-bold text-white shadow-md shadow-indigo-500/30">
                  {s.n}
                </span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="harga" className="mx-auto max-w-4xl px-6 py-24">
        <Reveal className="mb-14 text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Harga sederhana</h2>
          <p className="mt-3 text-neutral-600 dark:text-neutral-400">Mulai gratis, upgrade kalau butuh.</p>
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2">
          <Reveal>
            <div className="card h-full p-7">
              <h3 className="font-semibold">{PLANS.FREE.name}</h3>
              <div className="mt-2 text-3xl font-bold">Gratis</div>
              <p className="mt-1 text-sm text-neutral-500">Buat mulai & project kecil.</p>
              <ul className="mt-6 flex flex-col gap-2.5 text-sm">
                <Feat>Sampai {PLANS.FREE.maxMonitors} monitor</Feat>
                <Feat>Interval cek {PLANS.FREE.minIntervalSec / 60} menit</Feat>
                <Feat>Notifikasi Telegram</Feat>
                <Feat>Status page publik</Feat>
              </ul>
              <Link href="/login" className="btn-secondary mt-7 w-full">Mulai gratis</Link>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="relative h-full rounded-2xl border-2 border-indigo-500 bg-indigo-50/40 p-7 shadow-lg shadow-indigo-500/10 dark:bg-indigo-950/20">
              <span className="absolute -top-3 right-6 rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-semibold text-white">
                Populer
              </span>
              <h3 className="font-semibold">{PLANS.PRO.name}</h3>
              <div className="mt-2 text-3xl font-bold">
                {formatIDR(PLANS.PRO.priceIDR)}
                <span className="text-base font-normal text-neutral-500">/bulan</span>
              </div>
              <p className="mt-1 text-sm text-neutral-500">Buat yang serius soal uptime.</p>
              <ul className="mt-6 flex flex-col gap-2.5 text-sm">
                <Feat>Sampai {PLANS.PRO.maxMonitors} monitor</Feat>
                <Feat>Interval cek {PLANS.PRO.minIntervalSec / 60} menit</Feat>
                <Feat>Notifikasi Telegram</Feat>
                <Feat>Status page publik</Feat>
                <Feat>Bayar QRIS/e-wallet, tanpa auto-debit</Feat>
              </ul>
              <Link href="/login" className="btn-primary mt-7 w-full">Upgrade ke Pro</Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-6 py-20">
        <Reveal className="mb-12 text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Pertanyaan umum</h2>
        </Reveal>
        <div className="flex flex-col gap-3">
          {faqs.map((f, i) => (
            <Reveal key={f.q} delay={i * 0.05}>
              <div className="card p-6">
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{f.a}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-5xl px-6 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-8 py-16 text-center text-white shadow-xl shadow-indigo-500/20">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(30rem 20rem at 80% -20%, white, transparent 60%)" }} />
            <div className="relative">
              <h2 className="text-3xl font-bold tracking-tight">Jangan tunggu user yang ngasih tau.</h2>
              <p className="mx-auto mt-3 max-w-md text-indigo-100">
                Pasang monitor pertama kamu sekarang — gratis, cuma butuh semenit.
              </p>
              <Link href="/login" className="mt-8 inline-flex items-center justify-center rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition-all hover:bg-indigo-50 active:scale-[0.98]">
                Mulai gratis →
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-neutral-200/60 py-10 dark:border-neutral-800/60">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-6 text-sm text-neutral-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-indigo-600 to-violet-500 text-white">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12h4l3 8 4-16 3 8h4" />
              </svg>
            </span>
            <span className="font-medium text-neutral-700 dark:text-neutral-300">API Monitor</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-neutral-900 dark:hover:text-white">Masuk</Link>
            <Link href="#harga" className="hover:text-neutral-900 dark:hover:text-white">Harga</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feat({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <svg className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6 9 17l-5-5" />
      </svg>
      <span className="text-neutral-600 dark:text-neutral-400">{children}</span>
    </li>
  );
}
