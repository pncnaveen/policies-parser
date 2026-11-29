---
name: Policies Parser
type: architecture-spine
purpose: build-substrate
altitude: initiative
paradigm: hexagonal
scope: Policies Parser MVP — upload, search, aggregate, scheduled message, CPU restart
status: final
created: 2026-11-27
updated: 2026-11-28T23:10
binds: [FR-1, FR-2, FR-3, FR-3a, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9]
sources:
  - _bmad-output/planning-artifacts/prds/prd-policies-parser-2026-11-27/prd.md
  - _bmad-output/planning-artifacts/prds/prd-policies-parser-2026-11-27/addendum.md
companions:
  - c4-context-container.md
---

# Architecture Spine — Policies Parser

## Design Paradigm

**Hexagonal (ports and adapters).** One global hexagon in the repo: **domain** and **application** hold business rules and use cases; **adapters** translate HTTP, MongoDB/Prisma, worker-thread file I/O, CPU sampling, and the message poller. NestJS wires adapters only at the composition root (`main`, root module).

```mermaid
flowchart TB
  subgraph inbound["adapters/inbound"]
    HTTP["HTTP controllers"]
  end
  subgraph app["application"]
    UC["Use cases"]
    IN["Inbound ports"]
    OUT["Outbound ports"]
  end
  subgraph domain["domain"]
    DM["Entities / values / errors"]
  end
  subgraph outbound["adapters/outbound"]
    PR["Prisma persistence"]
    UPLOAD["Upload pipeline worker"]
    MSG["Event delivery worker"]
    CPU["CPU sample + exit"]
  end
  HTTP --> IN
  IN --> UC
  UC --> DM
  UC --> OUT
  OUT --> PR
  OUT --> UPLOAD
  OUT --> MSG
  OUT --> CPU
```

## Invariants & Rules

### AD-1 — Global hexagon and dependency direction [ADOPTED]

- **Binds:** all units
- **Prevents:** Nest/Prisma types and framework imports leaking into domain rules; circular adapter↔domain coupling
- **Rule:** Source under `src/domain` and `src/application` must not import `@nestjs/*`, `@prisma/*`, or `src/adapters/*`. `src/adapters/inbound` may import `application` only. `src/adapters/outbound` implement `application` outbound ports and may import Prisma/driver/worker APIs. Composition root (`src/main.ts`, `src/app.module.ts`) binds concrete adapters to ports.

### AD-2 — Upload validate-then-persist [ADOPTED]

- **Binds:** FR-1, FR-3, FR-3a, UJ-1
- **Prevents:** Partial Mongo writes when a later row fails date/header validation; divergent “skip row” vs “fail file” semantics
- **Rule:** `UploadPolicies` on the **main thread** only hands the file buffer to the `UploadPipelineWorker` port (AD-3) and **awaits** its result. Inside the worker, in order: (1) parse the entire file; (2) resolve headers **case-insensitively** against addendum canonical names, then validate every row (required dates, policy number / username per FR); (3) on FR-3a or FR-1 header failure, return the PRD client-error string with **no** persistence (HTTP adapter maps to Policies API error JSON per AD-6); (4) on success, persist via `PolicyUploadRepository` in one call chain (dimensions, then new policies only) and return inserted policy count. No parse, validation, or upload persistence runs on the main thread.

### AD-3 — Upload pipeline on worker threads [ADOPTED]

- **Binds:** FR-1, Cross-cutting upload work
- **Prevents:** Parse/validate/persist blocking the event loop; split implementations where only parsing runs in workers while validation or Mongo writes stay on the main thread
- **Rule:** Only the outbound `UploadPipelineWorker` adapter uses Node `worker_threads` (dedicated worker entry it owns). The worker loads shared **domain** + **application** upload logic (validation, orchestration) without Nest; worker-local bindings implement `PolicyUploadRepository` and file parsing (**CSV/TSV/XLSX** via SheetJS `xlsx` — comma, tab, or first sheet per extension). The main-thread use case awaits one worker message (success count or domain error). Inbound HTTP never spawns workers directly.

### AD-4 — Natural keys and upsert semantics [ADOPTED]

- **Binds:** FR-2, FR-3, FR-5, addendum mapping
- **Prevents:** Duplicate Agent/User/Account rows; second row overwriting User profile; double-counting existing policies
- **Rule:** Persist identity by PRD natural keys: `policy_number` (Policy), User lookup value in field **`firstname`** (same string as CSV `firstname` / product **Username** — no `username` column in Mongo), and shared dimension names (`agent`, `account_name`, `category_name`, `company_name`). First row for a given `firstname` creates User and links Agent/Account from that row; later same `firstname` rows insert Policy only and do not mutate User fields. Existing `policy_number` skips insert and is excluded from the upload inserted-count in the HTTP 200 body.

### AD-5 — Event scheduling and Message delivery (two collections) [ADOPTED]

- **Binds:** FR-6, FR-7, FR-8, UJ-3
- **Prevents:** Writing to Messages on accept; losing schedules after restart; duplicate Messages without a `processing` claim; collapsing schedule state into the delivered store
- **Rule:** **Events** collection: `message`, `scheduleAt` (UTC, minute resolution), `status: pending | processing | saved`. **Messages** collection: `eventId` (unique, references the source Event), `message` (copied from Event), `insertedAt` (UTC timestamp when the row is written). On valid `POST /message`, insert **Events** only with `status: pending` — no **Messages** row yet. An in-process delivery worker runs every 60s. Each tick selects Events whose `scheduleAt` minute is **≤ current UTC minute** and `status` is not `saved` (typically `pending`; reclaim `processing` after crash). On claim, set Event `processing`, insert one **Messages** row with that Event’s `eventId` (skip insert if a row with that `eventId` already exists), then set Event `saved`. A **unique index on `eventId`** enforces at most one Messages row per Event across retries. No Messages insert before the schedule minute begins (FR-6). Overdue Events complete within 2 minutes of process availability after restart/downtime (FR-8). Only one delivery worker is registered in the composition root.

### AD-6 — API bodies and status codes [ADOPTED]

- **Binds:** API Surface, FR-1, FR-4, FR-5, FR-6, FR-7
- **Prevents:** JSON wrappers on upload **success**; inconsistent search/aggregate field names; ambiguous client vs server faults on policies endpoints; mixed message vs error field names on JSON APIs
- **Rule:** **Upload success** remains the exact PRD plain-text body (`201`, `{count} policies uploaded`). **`POST /message`** success and failure return JSON `{ "message": string, "status": number }` where `status` matches the HTTP code and `message` uses the PRD strings (`Message received and will be stored on the mentioned date and time`, `mentioned date and time is already past`, `Invalid date and time`, `Internal server error`). **`POST /policies/upload`, `GET /policies/search`, and `GET /policies/aggregate` failures** return JSON `{ "error": string, "status": number }` where `status` matches the HTTP code and `error` uses the PRD message strings (`invalid file type`, `missing required column`, `invalid date value`, `username is required`, `user not found`, `Internal server error`). Search and aggregate **success** adapters emit JSON arrays with field names from FR-4/FR-5 (`policyNumber`, `username`, `count`, `policies`, etc.). The JSON key **`username`** is mapped from the stored User field **`firstname`** (and Policy search payloads copy that value). No global route prefix.

### AD-7 — CPU watchdog and PM2 supervisor [ADOPTED]

- **Binds:** FR-9
- **Prevents:** In-process “soft restart” that leaves stale handles; threshold ambiguity
- **Rule:** Outbound `CpuMonitor` samples **the main Node process** (not worker-thread isolates) CPU every 60s; one sample **strictly > 70%** calls `process.exit` with a non-zero code. Runtime deployment default: **PM2** with autorestart (documented in ops seed). Stored Policies and Events not yet `saved` remain in Mongo across exit.

### AD-8 — Prisma boundary [ADOPTED]

- **Binds:** persistence, FR-4, FR-5
- **Prevents:** ORM models becoming domain entities; use cases importing generated client types
- **Rule:** Prisma contract/client lives under `src/adapters/outbound/persistence/prisma`. Repositories implement outbound ports and map between domain types and persistence documents. **Read** paths (search, aggregate) and **non-upload** writes use the main-thread client. **Upload** writes use a worker-scoped repository instance (AD-3); same port interface, separate client lifecycle per worker. Multi-document atomicity for upload uses validate-then-persist (AD-2), not ORM transactions (Prisma Mongo has no `$transaction` in v8).

### AD-9 — Time and dates [ADOPTED]

- **Binds:** FR-6, FR-7, FR-4, FR-5
- **Prevents:** Local-time scheduling; date fields with time-of-day in API JSON
- **Rule:** Schedule times are UTC truncated to minutes. Policy dates stored and returned as calendar dates `YYYY-MM-DD`. Poller and `POST /message` validation use the same UTC minute clock.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | TypeScript `camelCase` in code; JSON/API fields match PRD (`policyNumber`, `agentName`, …). Mongo collections align with addendum (policy domain + **Events**, **Messages**). |
| Persistence vs API | User identity is stored as **`firstname`** in Mongo; HTTP query `username` and JSON **`username`** are the API name for that same value (adapter mapping only). |
| Data & formats | Upload **success** plain text per PRD; `POST /message` responses JSON `{ message, status }` per AD-6; policies endpoint **failures** JSON `{ error, status }` per AD-6. Policy File headers case-insensitive; search `username` case-sensitive. Unknown username → `404` `user not found`; known user, zero policies → `200` + `[]`. Blank gender → `null` in aggregate. |
| State & cross-cutting | v1 no auth. Errors: domain/application raise typed failures; inbound maps to HTTP. Logging at adapter boundaries; domain stays free of logger imports where possible (inject via port if needed). |
| Config | `MONGODB_URL`, listen port via env; PM2 ecosystem file for process name and autorestart. |

## Stack

| Name | Version |
| --- | --- |
| Node.js | 22.12+ (24.x LTS recommended; satisfies Nest 12 + Prisma 8) |
| NestJS (`@nestjs/core`) | 12.6.x |
| TypeScript | 5.9+ |
| Prisma ORM CLI (`prisma`) | 8.0.x RC |
| `@prisma/orm-mongo` | 8.0.x RC |
| MongoDB server | 8.0+ |
| SheetJS (`xlsx`) | current stable (CSV/TSV/XLSX parse in upload worker) |
| PM2 | 6.x (process supervisor) |

## Structural Seed

### C4 — Context & containers

See companion file `c4-context-container.md` for C4 Level 1–2 diagrams.

### Core persistence (conceptual)

Entity boxes list **stored fields** from `addendum.md` (natural keys, attributes, and **FK ids**). `id` values are document ids (e.g. Mongo ObjectId as string). The Prisma contract owns exact types and indexes.

```mermaid
erDiagram
  Agent {
    string id
    string name
  }
  Account {
    string id
    string name
  }
  PolicyCategory {
    string id
    string name
  }
  PolicyCarrier {
    string id
    string name
  }
  User {
    string id
    string firstname
    date dob
    string address
    string phoneNumber
    string state
    string zipCode
    string email
    string gender
    string userType
    string agentId
    string accountId
  }
  Policy {
    string id
    string policyNumber
    date policyStartDate
    date policyEndDate
    string userId
    string policyCategoryId
    string policyCarrierId
  }
  Event {
    string id
    string message
    datetime scheduleAt
    string status
  }
  Message {
    string id
    string eventId
    string message
    datetime insertedAt
  }
  Agent ||--o{ User : "agentId"
  Account ||--o{ User : "accountId"
  User ||--o{ Policy : "userId"
  PolicyCategory ||--o{ Policy : "policyCategoryId"
  PolicyCarrier ||--o{ Policy : "policyCarrierId"
  Event ||--o| Message : "eventId"
```

### Source tree

```text
src/
  domain/                 # entities, value objects, domain errors (pure TS)
  application/
    ports/                # inbound + outbound interfaces
    use-cases/            # UploadPolicies, SearchPolicies, AggregateUsers, ScheduleMessage, ...
  adapters/
    inbound/http/         # Nest controllers (thin)
    outbound/
      persistence/        # Prisma repos (main thread; shared impl reused in worker)
      upload-worker/      # worker_threads UploadPipelineWorker + worker repos
      scheduler/          # Event delivery worker (60s)
      monitor/            # CPU sample + exit
  main.ts
  app.module.ts           # Nest DI wiring only
prisma/
  contract.prisma         # or prisma schema per Prisma 8 mongo layout
ecosystem.config.cjs    # PM2
```

### Dependency rule (enforced by review/ESLint)

```mermaid
flowchart LR
  domain --> application
  application --> ports
  inbound --> application
  outbound --> application
  outbound --> domain
  main --> inbound
  main --> outbound
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Policy file upload (FR-1–3a) | `UploadPolicies` + `UploadPipelineWorker` | AD-2, AD-3, AD-4, AD-6, AD-8 |
| Search by Username (FR-4) | `SearchPoliciesByUsername` + Policy repo | AD-4, AD-6, AD-9 |
| Aggregate users (FR-5) | `AggregateUsersWithPolicies` + User/Policy repos | AD-4, AD-6 |
| Schedule message (FR-6–8) | `AcceptMessage` + `EventDeliveryWorker` | AD-5, AD-7, AD-9 |
| CPU restart (FR-9) | `CpuMonitor` adapter | AD-7 |

## Deferred

| Topic | Revisit when |
| --- | --- |
| Upload memory ceiling for very large files (validate-then-persist holds full parse in memory) | File size requirements appear |
| Extract message poller to separate PM2 process | CPU or scheduling isolation needed |
| MongoDB topology (replica set for optional driver sessions) | Ops hardens production |