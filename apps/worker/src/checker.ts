import { prisma, type Monitor } from "@api-monitor/db";
import { notify } from "./notify.js";

type Probe = {
  ok: boolean;
  statusCode: number | null;
  responseMs: number;
  error: string | null;
};

// Satu kali request HTTP ke endpoint, dengan timeout.
async function probe(monitor: Monitor): Promise<Probe> {
  const start = Date.now();

  // Guard: monitor tanpa url (route discovered belum di-approve) tidak bisa di-ping.
  // Worker sudah memfilter ini, tapi jaga-jaga agar tidak fetch(null).
  if (!monitor.url) {
    return { ok: false, statusCode: null, responseMs: 0, error: "URL belum diisi" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), monitor.timeoutMs);

  try {
    const res = await fetch(monitor.url, {
      method: monitor.method,
      signal: controller.signal,
      redirect: "follow",
    });
    return {
      ok: res.status === monitor.expectedStatus,
      statusCode: res.status,
      responseMs: Date.now() - start,
      error:
        res.status === monitor.expectedStatus
          ? null
          : `Status ${res.status}, harusnya ${monitor.expectedStatus}`,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      statusCode: null,
      responseMs: Date.now() - start,
      error: isTimeout
        ? `Timeout (> ${monitor.timeoutMs}ms)`
        : err instanceof Error
          ? err.message
          : "Request gagal",
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Cek satu monitor: rekam hasil, update status, buka/tutup incident,
 * dan trigger notifikasi HANYA saat status berubah (up<->down).
 */
export async function checkMonitor(monitor: Monitor): Promise<void> {
  const result = await probe(monitor);
  const newStatus = result.ok ? "UP" : "DOWN";

  await prisma.check.create({
    data: {
      monitorId: monitor.id,
      ok: result.ok,
      statusCode: result.statusCode,
      responseMs: result.responseMs,
      error: result.error,
    },
  });

  await prisma.monitor.update({
    where: { id: monitor.id },
    data: { status: newStatus, lastCheckedAt: new Date() },
  });

  // Deteksi transisi. PENDING (baru dibuat) tidak dianggap perubahan dari UP.
  const wasDown = monitor.status === "DOWN";
  const justWentDown = newStatus === "DOWN" && !wasDown;
  const justRecovered = newStatus === "UP" && wasDown;

  if (justWentDown) {
    await prisma.incident.create({
      data: { monitorId: monitor.id, cause: result.error },
    });
    await notify(monitor, "down", result.error ?? "Tidak merespons");
  } else if (justRecovered) {
    const open = await prisma.incident.findFirst({
      where: { monitorId: monitor.id, resolvedAt: null },
      orderBy: { startedAt: "desc" },
    });
    if (open) {
      await prisma.incident.update({
        where: { id: open.id },
        data: { resolvedAt: new Date() },
      });
    }
    await notify(monitor, "recovered", `Response ${result.responseMs}ms`);
  }
}
