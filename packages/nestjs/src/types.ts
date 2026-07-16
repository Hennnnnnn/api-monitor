// Kontrak internal package ini. Duplikat sengaja dari @api-monitor/sdk —
// tsc-based package ini gak depend ke situ (workspace:* gak resolve pas
// git-install per-subpath). Lihat memory sdk-library-plan.md.

export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

/** Satu route ternormalisasi. Param pakai gaya `:name` (mis. /users/:id). */
export type Route = {
  method: HttpMethod;
  path: string;
};

export type ApiMonitorConfig = {
  /** API key project. Default dari env API_MONITOR_KEY. Kalau kosong -> SDK no-op. */
  apiKey?: string;
  /** Host publik app ini (mis. https://api.client.com). Default env API_MONITOR_BASE_URL. */
  baseUrl?: string;
  /** Endpoint ingest dashboard self-host. Default env API_MONITOR_INGEST_URL. Kalau kosong -> no-op. */
  ingestUrl?: string;
  /** Tampilkan log internal SDK. Default false. */
  debug?: boolean;
};
