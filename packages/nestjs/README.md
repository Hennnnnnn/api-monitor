# @hendrijonathan/api-monitoring-nestjs

NestJS module: auto-discover semua route di app kamu (`@Controller`/`@Get`/`@Post`/...) dan daftarin ke dashboard [api-monitor](https://github.com/Hennnnnnn/api-monitor) (self-host) tiap kali app boot.

Route baru masuk sebagai `DISCOVERED` + **paused** — kamu approve manual dan isi sample URL per route sebelum di-ping.

## Install

Belum publish ke npm registry — install langsung dari GitHub, pin ke tag biar stabil:

```bash
npm install github:Hennnnnnn/api-monitor#v0.1.0&path:packages/nestjs
# atau pakai pnpm/yarn dengan syntax yang sama
```

`package.json`:

```json
"dependencies": {
  "@hendrijonathan/api-monitoring-nestjs": "github:Hennnnnnn/api-monitor#v0.1.0&path:packages/nestjs"
}
```

### pnpm: izinkan build script

pnpm block build script dari git dependency secara default (supply-chain protection). Package ini butuh `tsc` jalan sekali pas install (dist gak di-commit ke git). Tambahin ke `pnpm-workspace.yaml`:

```yaml
allowBuilds:
  '@hendrijonathan/api-monitoring-nestjs@https://codeload.github.com/Hennnnnnn/api-monitor/tar.gz/<COMMIT_HASH>#path:packages/nestjs': true
```

`<COMMIT_HASH>` muncul di pesan error `ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED` pas `pnpm install` pertama kali — copy exact key dari situ, run install lagi.

## Setup

```typescript
import { ApiMonitorModule } from '@hendrijonathan/api-monitoring-nestjs';

@Module({
  imports: [
    ApiMonitorModule, // baca config dari env, no args
    // ...
  ],
})
export class AppModule {}
```

## Env vars

| Var | Wajib | Keterangan |
|---|---|---|
| `API_MONITOR_KEY` | ya | API key project, dari dashboard → Projects → Create Project |
| `API_MONITOR_INGEST_URL` | ya | URL endpoint ingest dashboard kamu, mis. `http://localhost:3001/api/ingest/routes` |
| `API_MONITOR_BASE_URL` | tidak | Base URL app kamu, dikirim sebagai referensi (buat susun sample URL di dashboard) |

Kosongin `API_MONITOR_KEY` atau `API_MONITOR_INGEST_URL` → module diam total (warn sekali di log, gak crash app). Aman dipasang di semua environment, tinggal isi env var di environment yang mau di-monitor aja.

### Override manual (skip env)

```typescript
ApiMonitorModule.forRoot({
  apiKey: '...',
  ingestUrl: '...',
  baseUrl: '...',
  debug: true, // log tiap kali berhasil kirim
})
```

## Cara kerja

- Jalan sekali di `onApplicationBootstrap` (setelah semua module lain init).
- Scan route via `DiscoveryService`/`Reflector` — baca metadata decorator, bukan `_router.stack`. Support `GET`/`POST`/`PUT`/`DELETE`/`PATCH`. `@All`/wildcard di-skip.
- De-bounce: cuma kirim ulang kalau daftar route berubah dari kirim terakhir (hash-based), biar gak spam tiap restart.
- Global prefix (`app.setGlobalPrefix(...)`) ke-detect otomatis lewat `ApplicationConfig` — path yang dikirim sudah termasuk prefix, gak perlu isi manual lagi. Versioning (`enableVersioning`) belum didukung.
