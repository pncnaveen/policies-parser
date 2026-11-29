# Policies Parser

Backend HTTP service for insurance policy book operations: bulk file upload, per-user policy search, user rollups, and scheduled message delivery. Built with **NestJS** and **hexagonal architecture** (domain and application at the center; HTTP, MongoDB, worker threads, and monitors as adapters).

There is no UI or authentication in v1—the API is intended for trusted operator access on a reachable network.

## Features

- **Policy file upload** — Accept CSV, TSV, or XLSX; validate the entire file on a worker thread before any MongoDB write; report how many new policies were inserted (duplicates skipped by `policy_number`).
- **Policy search** — Look up all policies for a support user by first name (`username` query parameter, case-sensitive).
- **Aggregate** — Paginated list of users with policy count and nested policies (`page`, `limit` query parameters).
- **Scheduled messages** — Accept a message and UTC schedule minute; persist as an Event and deliver to Messages within the poller window, including after process restart.
- **CPU watchdog** — Sample main-process CPU every 60 seconds; exit when utilization is strictly above 70%; PM2 autorestart in production; stored policies and undelivered events survive restart.

## Tech stack

| Component | Version / note |
| --- | --- |
| Node.js | 22.12+ (24.x LTS recommended) |
| NestJS | 11.x |
| TypeScript | 5.9+ |
| Prisma ORM (Mongo) | 8.0.x RC (`prisma`, `@prisma/orm-mongo`) |
| MongoDB | 8.x (see `docker-compose.yml` for local) |
| SheetJS | `xlsx` — CSV, TSV, and first-sheet XLSX in the upload worker |
| PM2 | 6.x — global install for production supervision |

## Architecture

**Hexagonal (ports and adapters).** Business rules and use cases live under `src/domain` and `src/application`. Inbound HTTP controllers and outbound persistence, upload workers, message poller, and CPU monitor live under `src/adapters`. NestJS wires adapters only at the composition root (`main.ts`, `app.module.ts`). Domain and application code do not import `@nestjs/*`, `@prisma/*`, or adapters.

```mermaid
flowchart TB
  specialist["Support Specialist"]
  svc["Policies Parser\n(NestJS API)"]
  mongo[("MongoDB")]
  pm2["PM2\n(supervisor)"]

  specialist -->|"HTTP: upload, search, aggregate, message"| svc
  svc -->|"read/write policies, users, messages"| mongo
  pm2 -->|"autorestart on exit"| svc
  svc -.->|"exit when CPU > 70%"| pm2
```

| In-process concern | Role |
| --- | --- |
| HTTP API | Multipart upload, JSON search/aggregate/message |
| Application | Use cases behind inbound ports; orchestrates outbound ports |
| Upload worker | Parse, validate, persist uploads in `worker_threads` |
| Event delivery worker | 60s tick: claim due Events, write Messages, mark saved |
| CPU monitor | 60s main-process sample; `process.exit` above threshold |
| Prisma Mongo adapter | Repositories for policies domain, Events, Messages |

### Project structure

```text
src/domain/
src/application/ports/
src/application/use-cases/
src/adapters/inbound/http/
src/adapters/outbound/persistence/
src/adapters/outbound/upload-worker/
src/adapters/outbound/scheduler/
src/adapters/outbound/monitor/
src/prisma/                 # contract.prisma, generated contract
prisma/
test/
ecosystem.config.cjs        # PM2 production entry
docker-compose.yml          # local MongoDB
```

## Local setup

1. **Prerequisites:** Node.js 22.12+, Docker (for MongoDB), npm.
2. Copy environment: `cp .env.example .env` and adjust `MONGODB_URL` / `PORT` if needed.
3. Start MongoDB: `docker compose up -d`
4. Install dependencies: `npm install`
5. Build: `npm run build`
6. Run in development: `npm run start:dev` (watch mode; CPU monitor active)

The Prisma data contract is committed under `src/prisma/`. After changing `contract.prisma`, run `npm run contract:emit`.

**HTTP surface (summary):** `GET /health`, `POST /policies/upload`, `GET /policies/search?username=…`, `GET /policies/aggregate`, `POST /message`. Request and response shapes match the OpenAPI spec (see below).

## Testing

Unit tests use the Node built-in test runner:

```bash
npm run test:unit
```

Coverage includes domain validation and scheduling, selected application use cases, and HTTP adapter helpers (messages, aggregate query parsing, CPU sampling).

## Runtime (production)

1. Set `MONGODB_URL` in `.env`.
2. `npm run build`
3. Install PM2 (`npm i -g pm2`; 6.x recommended) and run `pm2 start ecosystem.config.cjs` — autorestarts after CPU-driven `process.exit` (main-process sample every 60s, exit when utilization is strictly above 70%).

`npm run start:dev` also runs the monitor; without PM2 a CPU trip ends the process until you start it again. In-flight HTTP may be cut off on exit.

Stored policies and events not yet marked saved remain in Mongo across restart. Upload worker threads are not included in the CPU sample.

## API documentation

With the app running: **Swagger UI** at `http://localhost:PORT/api` and OpenAPI JSON at `http://localhost:PORT/api/openapi.json` (default `PORT=3000`).