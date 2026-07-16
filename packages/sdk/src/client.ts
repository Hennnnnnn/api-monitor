import { createHash } from "node:crypto";
import type { ApiMonitorConfig, Route } from "./types.js";

// Endpoint ingest default. Ganti lewat config.ingestUrl / env kalau self-host.
const DEFAULT_INGEST_URL = "https://api-monitor.app/api/ingest/routes";
const SDK_VERSION = "0.1.0";
const RETRIES = 2;
const RETRY_DELAY_MS = 1000;

type Resolved = {
  apiKey: string;
  baseUrl?: string;
  ingestUrl: string;
  debug: boolean;
};

function resolveConfig(cfg: ApiMonitorConfig): Resolved | null {
  const apiKey = cfg.apiKey ?? process.env.API_MONITOR_KEY;
  // Fail-safe: tanpa key, SDK diam total. Monitoring mati != app host boleh mati.
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: cfg.baseUrl ?? process.env.API_MONITOR_BASE_URL,
    ingestUrl:
      cfg.ingestUrl ?? process.env.API_MONITOR_INGEST_URL ?? DEFAULT_INGEST_URL,
    debug: cfg.debug ?? false,
  };
}

// Dedup + urut stabil, biar hash konsisten antar-restart untuk route set yang sama.
function normalize(routes: Route[]): Route[] {
  const seen = new Map<string, Route>();
  for (const r of routes) {
    seen.set(`${r.method} ${r.path}`, r);
  }
  return [...seen.values()].sort((a, b) =>
    `${a.method} ${a.path}`.localeCompare(`${b.method} ${b.path}`),
  );
}

function hashRoutes(routes: Route[]): string {
  const key = routes.map((r) => `${r.method} ${r.path}`).join("\n");
  return createHash("sha256").update(key).digest("hex");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Kirim daftar route ke dashboard. TIDAK PERNAH throw — kegagalan apa pun
 * (network, auth, dsb.) cuma di-log sekali. App host wajib tetap jalan.
 *
 * De-bounce: cuma kirim kalau hash route set berubah dari kirim terakhir.
 * Restart dengan route sama = skip (redam spam ingest).
 */
export function createReporter(cfg: ApiMonitorConfig) {
  const resolved = resolveConfig(cfg);
  let lastHash: string | null = null;

  const log = (msg: string) => {
    if (resolved?.debug) console.log(`[api-monitor] ${msg}`);
  };
  const warn = (msg: string) => console.warn(`[api-monitor] ${msg}`);

  async function report(rawRoutes: Route[]): Promise<void> {
    try {
      if (!resolved) {
        warn("API_MONITOR_KEY tidak diset — monitoring nonaktif.");
        return;
      }

      const routes = normalize(rawRoutes);
      const hash = hashRoutes(routes);
      if (hash === lastHash) {
        log(`route tidak berubah (${routes.length}), skip ingest.`);
        return;
      }

      const body = JSON.stringify({
        baseUrl: resolved.baseUrl,
        sdkVersion: SDK_VERSION,
        routes,
      });

      for (let attempt = 0; attempt <= RETRIES; attempt++) {
        try {
          const res = await fetch(resolved.ingestUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${resolved.apiKey}`,
            },
            body,
          });
          if (res.ok) {
            lastHash = hash;
            log(`${routes.length} route terdaftar.`);
            return;
          }
          // 4xx = salah konfigurasi, retry percuma. 5xx = coba lagi.
          if (res.status < 500) {
            warn(`ingest ditolak (${res.status}). Cek API key / base URL.`);
            return;
          }
          throw new Error(`status ${res.status}`);
        } catch (err) {
          if (attempt === RETRIES) {
            warn(
              `gagal kirim route setelah ${RETRIES + 1}x: ${
                err instanceof Error ? err.message : "unknown"
              }. App tetap jalan.`,
            );
            return;
          }
          await sleep(RETRY_DELAY_MS * (attempt + 1));
        }
      }
    } catch (err) {
      // Jaring pengaman terakhir: apa pun yang lolos, jangan sampai naik ke app host.
      warn(
        `error tak terduga: ${
          err instanceof Error ? err.message : "unknown"
        }. Diabaikan.`,
      );
    }
  }

  return { report };
}
