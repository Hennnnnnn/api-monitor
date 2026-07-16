// Self-check: `tsx src/discovery.test.ts`. Butuh @nestjs/testing beneran
// (bukan fake object) — metadata decorator cuma keisi lewat DI container asli.
import "reflect-metadata";
import assert from "node:assert";
import { Controller, Get, Post, Put, Delete, Patch, All } from "@nestjs/common";
import { ApplicationConfig, DiscoveryModule } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { RouteDiscovery } from "./discovery";

@Controller("users")
class UsersController {
  @Get()
  list() {}

  @Get(":id")
  getOne() {}

  @Post()
  create() {}

  @Put(":id")
  update() {}

  @Patch(":id")
  patch() {}

  @Delete(":id")
  remove() {}

  @All("wildcard") // harus di-skip
  wildcard() {}
}

@Controller("health")
class HealthController {
  @Get()
  check() {}
}

async function main() {
  const moduleRef = await Test.createTestingModule({
    imports: [DiscoveryModule],
    controllers: [UsersController, HealthController],
    providers: [RouteDiscovery],
  }).compile();

  const discovery = moduleRef.get(RouteDiscovery);
  const routes = discovery.discover();
  const keys = routes.map((r) => `${r.method} ${r.path}`).sort();

  assert.deepEqual(keys, [
    "DELETE /users/:id",
    "GET /health",
    "GET /users",
    "GET /users/:id",
    "PATCH /users/:id",
    "POST /users",
    "PUT /users/:id",
  ]);

  // Global prefix ("api" via app.setGlobalPrefix) harus ke-baca otomatis.
  const applicationConfig = moduleRef.get(ApplicationConfig);
  applicationConfig.setGlobalPrefix("api");
  const prefixedKeys = discovery.discover().map((r) => `${r.method} ${r.path}`).sort();
  assert.deepEqual(prefixedKeys, [
    "DELETE /api/users/:id",
    "GET /api/health",
    "GET /api/users",
    "GET /api/users/:id",
    "PATCH /api/users/:id",
    "POST /api/users",
    "PUT /api/users/:id",
  ]);

  console.log("✓ discovery self-check lulus");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
