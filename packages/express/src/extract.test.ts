// Self-check tanpa framework: `tsx src/extract.test.ts`.
// Pakai stack Express palsu (bentuk _router.stack) — tak perlu express asli.
import assert from "node:assert";
import { extractExpressRoutes } from "./extract.js";

// Tiru struktur app._router.stack Express 4.
const fakeApp = {
  _router: {
    stack: [
      { route: { path: "/health", methods: { get: true } } },
      { route: { path: "/users", methods: { get: true, post: true } } },
      { route: { path: "/users/:id", methods: { get: true, delete: true } } },
      // layer non-route (middleware) harus diabaikan
      { name: "query", handle: {} },
      // nested router
      {
        name: "router",
        handle: {
          stack: [{ route: { path: "/orders", methods: { get: true } } }],
        },
      },
    ],
  },
};

const routes = extractExpressRoutes(fakeApp);
const keys = routes.map((r) => `${r.method} ${r.path}`).sort();

assert.deepEqual(keys, [
  "DELETE /users/:id",
  "GET /health",
  "GET /orders",
  "GET /users",
  "GET /users/:id",
  "POST /users",
]);

// Bukan app Express -> [] (tidak throw).
assert.deepEqual(extractExpressRoutes({}), []);
assert.deepEqual(extractExpressRoutes(null), []);

// Express 5 pakai app.router (bukan _router).
const app5 = { router: { stack: [{ route: { path: "/v5", methods: { get: true } } }] } };
assert.deepEqual(
  extractExpressRoutes(app5).map((r) => `${r.method} ${r.path}`),
  ["GET /v5"],
);

console.log("✓ extract self-check lulus");
