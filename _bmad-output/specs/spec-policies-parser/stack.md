# Stack and structure — Policies Parser

## Runtime stack

| Component | Version / note |
| --- | --- |
| Node.js | 22.12+ (24.x LTS recommended) |
| NestJS | 12.6.x |
| TypeScript | 5.9+ |
| Prisma ORM | 8.0.x RC (`prisma`, `@prisma/orm-mongo`) |
| MongoDB | 8.0+ |
| PM2 | 6.x — autorestart after CPU-driven `process.exit` |

## Hexagonal layout

- **domain** — entities, values, errors (pure TS).
- **application** — use cases and inbound/outbound ports.
- **adapters/inbound/http** — thin Nest controllers.
- **adapters/outbound** — Prisma repos, upload `worker_threads` pipeline, 60s event delivery worker, CPU monitor.
- **main.ts / app.module.ts** — composition root only.

Dependency rule: `domain` and `application` do not import `@nestjs/*`, `@prisma/*`, or `src/adapters/*`. Repositories implement outbound ports and map to domain types; Prisma lives under `adapters/outbound/persistence/prisma`.

## Upload and persistence rules

- Main thread: `UploadPolicies` awaits `UploadPipelineWorker` only.
- Worker: parse entire file → validate all rows → on failure return PRD error with **no** writes → else persist dimensions and new policies only.
- Upload writes use worker-scoped Prisma client; reads and non-upload writes use main-thread client.
- Natural keys: `policy_number`, `firstname`, shared dimension names; first `firstname` row creates User; later rows add policies only; duplicate policy numbers skipped from count.

## Message delivery

- **Events**: `message`, `scheduleAt` (UTC minute), `status`.
- **Messages**: unique `eventId`, `message`, `insertedAt`.
- Poller every 60s: claim due Events (`processing`), insert Messages if none for `eventId`, set `saved`.

## Policy file parsing

- **CSV, TSV, XLSX:** [SheetJS](https://sheetjs.com/) (`xlsx` package) in the upload worker. `.csv` and `.tsv` use `FS` `,` and tab respectively; `.xlsx` uses the first sheet only. Same column set for all three.
- **Headers:** case-insensitive match to canonical names in `column-mapping.md` (distinct from case-sensitive `username` search).

## Config

- `MONGODB_URL`, listen port via env; `ecosystem.config.cjs` for PM2.

## Reference tree

```text
src/domain/
src/application/ports/
src/application/use-cases/
src/adapters/inbound/http/
src/adapters/outbound/persistence/
src/adapters/outbound/upload-worker/
src/adapters/outbound/scheduler/
src/adapters/outbound/monitor/
prisma/
ecosystem.config.cjs
```