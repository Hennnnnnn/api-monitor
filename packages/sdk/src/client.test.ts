// Self-check ringan (tanpa framework): `node --import tsx src/client.test.ts`
// Fokus: fail-safe (no key = diam), de-bounce (hash sama = skip), no-throw.
import assert from "node:assert";
import { createReporter } from "./client.js";
import type { Route } from "./types.js";

const routes: Route[] = [
  { method: "GET", path: "/users" },
  { method: "POST", path: "/users" },
];

// Stub fetch, hitung berapa kali ingest kepanggil.
let calls = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = (async () => {
  calls++;
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}) as typeof fetch;

async function main() {
  // 1. Tanpa apiKey -> no-op, tidak fetch, tidak throw.
  delete process.env.API_MONITOR_KEY;
  const silent = createReporter({});
  await silent.report(routes);
  assert.equal(calls, 0, "tanpa key harus no-op");

  // 2. Dengan key -> kirim sekali.
  const r = createReporter({ apiKey: "apim_test", ingestUrl: "http://x/ingest" });
  await r.report(routes);
  assert.equal(calls, 1, "kirim pertama");

  // 3. De-bounce: route set sama (urutan beda) -> skip.
  await r.report([routes[1]!, routes[0]!]);
  assert.equal(calls, 1, "route sama harus skip");

  // 4. Route berubah -> kirim lagi.
  await r.report([...routes, { method: "GET", path: "/new" }]);
  assert.equal(calls, 2, "route berubah harus kirim");

  // 5. Fetch meledak -> ditelan, tidak throw.
  globalThis.fetch = (async () => {
    throw new Error("network down");
  }) as typeof fetch;
  const r2 = createReporter({ apiKey: "apim_x", ingestUrl: "http://x/ingest" });
  await assert.doesNotReject(() => r2.report(routes), "error network tidak boleh throw");

  globalThis.fetch = realFetch;
  console.log("✓ semua self-check lulus");
}

main();
