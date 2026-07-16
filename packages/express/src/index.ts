import { createReporter, type ApiMonitorConfig } from "@api-monitor/sdk";
import { extractExpressRoutes } from "./extract.js";

/**
 * Daftarkan route Express app ke dashboard API Monitor.
 *
 * Panggil SETELAH semua route terdaftar (mis. tepat sebelum/ sesudah app.listen).
 *
 *   import express from "express";
 *   import { apiMonitor } from "@api-monitor/express";
 *
 *   const app = express();
 *   app.get("/health", ...);
 *   app.listen(3000, () => apiMonitor(app)); // key & baseUrl dari env
 *
 * Tidak pernah throw: kalau gagal, app tetap jalan. Config kosong -> baca env
 * API_MONITOR_KEY / API_MONITOR_BASE_URL.
 */
export function apiMonitor(app: unknown, config: ApiMonitorConfig = {}): void {
  try {
    const routes = extractExpressRoutes(app);
    const reporter = createReporter(config);
    // Fire-and-forget: jangan blokir startup app host.
    void reporter.report(routes);
  } catch (err) {
    console.warn(
      `[api-monitor] gagal inisialisasi: ${
        err instanceof Error ? err.message : "unknown"
      }. App tetap jalan.`,
    );
  }
}

export { extractExpressRoutes };
export type { ApiMonitorConfig } from "@api-monitor/sdk";
