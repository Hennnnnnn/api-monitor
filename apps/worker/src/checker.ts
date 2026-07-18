import { prisma, type Monitor } from "@api-monitor/db";
import got, { TimeoutError } from "got";
import { notify } from "./notify.js";

type Probe = {
  ok: boolean;
  statusCode: number | null;
  responseMs: number;
  error: string | null;
  dnsMs: number | null;
  tcpMs: number | null;
  tlsMs: number | null;
  ttfbMs: number | null;
  totalMs: number | null;
};

async function probe(monitor: Monitor): Promise<Probe> {
  if (!monitor.url) {
    return { ok: false, statusCode: null, responseMs: 0, error: "URL belum diisi", dnsMs: null, tcpMs: null, tlsMs: null, ttfbMs: null, totalMs: null };
  }

  try {
    const res = await got(monitor.url, {
      method: monitor.method,
      timeout: { request: monitor.timeoutMs },
      retry: { limit: 0 },
      throwHttpErrors: false,
      followRedirect: true,
    });

    const p = res.timings.phases;
    const ok = res.statusCode === monitor.expectedStatus;

    return {
      ok,
      statusCode: res.statusCode,
      responseMs: Math.round(p.total ?? Date.now()),
      error: ok ? null : `Status ${res.statusCode}, harusnya ${monitor.expectedStatus}`,
      dnsMs: p.dns ?? null,
      tcpMs: p.tcp ?? null,
      tlsMs: p.tls ?? null,
      ttfbMs: p.firstByte ?? null,
      totalMs: p.total ?? null,
    };
  } catch (err) {
    const isTimeout = err instanceof TimeoutError;
    const partial = err instanceof Error && "timings" in err
      ? (err as { timings: { phases: Record<string, number> } }).timings.phases
      : null;

    return {
      ok: false,
      statusCode: null,
      responseMs: Date.now(),
      error: isTimeout
        ? `Timeout (> ${monitor.timeoutMs}ms)`
        : err instanceof Error
          ? err.message
          : "Request gagal",
      dnsMs: partial?.dns ?? null,
      tcpMs: partial?.tcp ?? null,
      tlsMs: partial?.tls ?? null,
      ttfbMs: partial?.firstByte ?? null,
      totalMs: partial?.total ?? null,
    };
  }
}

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
      dnsMs: result.dnsMs,
      tcpMs: result.tcpMs,
      tlsMs: result.tlsMs,
      ttfbMs: result.ttfbMs,
      totalMs: result.totalMs,
    },
  });

  await prisma.monitor.update({
    where: { id: monitor.id },
    data: { status: newStatus, lastCheckedAt: new Date() },
  });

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
