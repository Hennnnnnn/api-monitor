import { prisma } from "@api-monitor/db";
import { checkMonitor } from "./checker.js";

const TICK_MS = Number(process.env.WORKER_TICK_MS ?? 15000);

// Cari monitor yang "jatuh tempo": belum pernah dicek, atau
// (sekarang - lastCheckedAt) >= intervalSec. Lalu cek semuanya paralel.
async function tick(): Promise<void> {
  const now = Date.now();

  // Hanya monitor aktif yang punya target ping konkret.
  // Skip: paused, archived (route hilang dari deploy), dan discovered yang
  // belum di-approve (url masih null).
  const candidates = await prisma.monitor.findMany({
    where: { paused: false, archivedAt: null, url: { not: null } },
  });

  const due = candidates.filter((m) => {
    if (!m.lastCheckedAt) return true;
    return now - m.lastCheckedAt.getTime() >= m.intervalSec * 1000;
  });

  if (due.length === 0) return;

  console.log(`[tick] ${due.length} monitor jatuh tempo, mengecek...`);
  await Promise.allSettled(due.map((m) => checkMonitor(m)));
}

async function main(): Promise<void> {
  console.log(`[worker] mulai. Tick tiap ${TICK_MS}ms.`);

  // Loop yang gak overlap: tunggu tick selesai baru jadwalin berikutnya.
  const loop = async () => {
    try {
      await tick();
    } catch (err) {
      console.error("[tick] error:", err);
    } finally {
      setTimeout(loop, TICK_MS);
    }
  };
  await loop();
}

const shutdown = async () => {
  console.log("\n[worker] shutting down...");
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

main().catch(async (err) => {
  console.error("[worker] fatal:", err);
  await prisma.$disconnect();
  process.exit(1);
});
