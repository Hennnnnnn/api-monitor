// Kontrak yang dipenuhi tiap adapter framework. Adapter cuma ekstrak route;
// core urus auth, dedup, ingest, fail-safe.

export type HttpMethod = "GET" | "POST" | "HEAD" | "PUT" | "PATCH" | "DELETE" | "OPTIONS";

/** Satu route ternormalisasi. Param pakai gaya `:name` (mis. /users/:id). */
export type Route = {
  method: HttpMethod;
  path: string;
};

/** Adapter = fungsi murni yang baca route table framework jadi Route[]. */
export type Adapter = (app: unknown) => Route[];

export type ApiMonitorConfig = {
  /** API key project. Default dari env API_MONITOR_KEY. Kalau kosong -> SDK no-op. */
  apiKey?: string;
  /** Host publik app ini (mis. https://api.client.com). Default env API_MONITOR_BASE_URL. */
  baseUrl?: string;
  /** Endpoint ingest dashboard. Default env API_MONITOR_INGEST_URL atau host publik kita. */
  ingestUrl?: string;
  /** Tampilkan log internal SDK. Default false. */
  debug?: boolean;
};
