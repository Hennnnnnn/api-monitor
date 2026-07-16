import type { HttpMethod, Route } from "@api-monitor/sdk";

// Bentuk minimal internal Express yang kita baca. Sengaja longgar (unknown app).
type Layer = {
  route?: {
    path?: string | string[];
    methods?: Record<string, boolean>;
  };
  name?: string;
  handle?: { stack?: Layer[] };
  regexp?: RegExp;
};

const METHODS = new Set<HttpMethod>([
  "GET",
  "POST",
  "HEAD",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
]);

// Ambil stack router, kompatibel Express 4 (_router) & 5 (router).
function getStack(app: unknown): Layer[] | null {
  const a = app as { _router?: { stack?: Layer[] }; router?: { stack?: Layer[] } };
  return a?._router?.stack ?? a?.router?.stack ?? null;
}

// Gabung prefix mount router bersarang + path route. Prefix jarang bisa dibaca
// akurat dari regexp; untuk MVP kita fokus path route langsung + satu level mount.
function walk(stack: Layer[], prefix: string, out: Route[]): void {
  for (const layer of stack) {
    if (layer.route) {
      const paths = Array.isArray(layer.route.path)
        ? layer.route.path
        : [layer.route.path];
      const methods = Object.keys(layer.route.methods ?? {});
      for (const p of paths) {
        if (typeof p !== "string") continue;
        for (const m of methods) {
          const method = m.toUpperCase() as HttpMethod;
          if (!METHODS.has(method)) continue;
          out.push({ method, path: joinPath(prefix, p) });
        }
      }
    } else if (layer.name === "router" && layer.handle?.stack) {
      // Router bersarang (app.use('/api', router)). Prefix mount sulit dari
      // regexp; sisakan prefix apa adanya (MVP). ponytail: prefix mount belum
      // di-resolve, tambah parsing regexp kalau butuh path lengkap.
      walk(layer.handle.stack, prefix, out);
    }
  }
}

function joinPath(prefix: string, path: string): string {
  if (!prefix) return path;
  return (prefix.replace(/\/$/, "") + "/" + path.replace(/^\//, "")).replace(
    /\/+/g,
    "/",
  );
}

/** Baca route table Express jadi Route[]. Return [] kalau bukan app Express. */
export function extractExpressRoutes(app: unknown): Route[] {
  const stack = getStack(app);
  if (!stack) return [];
  const out: Route[] = [];
  walk(stack, "", out);
  // Dedup (route bisa muncul ganda kalau di-mount berkali).
  const seen = new Map<string, Route>();
  for (const r of out) seen.set(`${r.method} ${r.path}`, r);
  return [...seen.values()];
}
