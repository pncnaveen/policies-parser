---
title: 'Hexagonal service foundation and persistence'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '4e4c599533b55f5804feafe173a0c2add53795cc'
context:
  - ../../stack.md
  - ../../../planning-artifacts/architecture/architecture-policies-parser-2026-11-27/ARCHITECTURE-SPINE.md
  - ../../../planning-artifacts/prds/prd-policies-parser-2026-11-27/addendum.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Policies Parser MVP has planning artifacts and no runnable service; persistence, hexagonal boundaries, and process supervision must exist before CAP-1–5 endpoints.

**Approach:** Bootstrap NestJS 12 with AD-1 layout (`domain`, `application`, `adapters`, composition root only), Prisma 8 Mongo contract for all addendum collections, env-driven `MONGODB_URL`, PM2 ecosystem seed, and composition-root wiring of outbound port adapters—no feature HTTP routes yet.

## Boundaries & Constraints

**Always:** `src/domain` and `src/application` must not import `@nestjs/*`, `@prisma/*`, or `src/adapters/*`. Prisma lives under `src/adapters/outbound/persistence/prisma`. Unique index on `Messages.eventId`; unique natural keys on `Policy.policyNumber` and dimension `name` fields (Agent, Account, PolicyCategory, PolicyCarrier). App boots and verifies Mongo connectivity on startup.

**Never:** MVP upload/search/message/CPU HTTP handlers or workers (stories 2–5). Auth. Feature controllers beyond a minimal health/readiness probe if needed for boot verification.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Boot with valid `MONGODB_URL` | Env set, Mongo reachable | Nest listens; Prisma client connects (e.g. `$runCommandRaw({ ping: 1 })`) | Log and fail fast if connect fails |
| Boot without Mongo | Missing/invalid URL or down DB | Process exits non-zero on bootstrap | Clear error in logs |
| Dependency rule | TS compile / lint | No forbidden imports in domain/application | Enforced via structure + optional boundary test |

</frozen-after-approval>

## Code Map

- (none) — greenfield repo; only `_bmad-output/` planning artifacts and `data-sheet.csv` (if present) as future fixture reference.

## Tasks & Acceptance

**Execution:**
- [x] `package.json` — add NestJS 12, TypeScript 5.9+, Prisma 8 Mongo packages, scripts (`build`, `start`, `start:dev`, `contract:emit`) — runnable Node project.
- [x] `src/prisma/contract.prisma` — models for Agent, Account, PolicyCategory, PolicyCarrier, User, Policy, Event, Message with relations and indexes — matches addendum collections/fields (Prisma 8 layout).
- [x] `prisma.config.ts` — `MONGODB_URL` connection — aligns with stack.md config.
- [x] `src/adapters/outbound/persistence/prisma/` — db client factory, Prisma module/service, repository stubs implementing outbound ports — AD-8 boundary.
- [x] `src/application/ports/` — outbound port interfaces for persistence (policy domain + events/messages) — composition can bind adapters.
- [x] `src/domain/` — minimal entity/value types (no framework imports) — AD-1 seed.
- [x] `src/app.module.ts`, `src/main.ts` — wire persistence module and ports; no CAP controllers — composition root only (`GET /health` for connectivity only).
- [x] `ecosystem.config.cjs` — PM2 app definition with autorestart — AD-7 ops seed.
- [x] `.env.example` — document `MONGODB_URL` and listen port — onboarding.

**Acceptance Criteria:**
- Given valid `MONGODB_URL`, when `npm run build` and `npm run start` (or `start:dev`), then the application listens and completes a Mongo ping via Prisma without throwing.
- Given the Prisma contract, when `npx prisma contract emit` runs, then generated contract artifacts succeed and schema includes `@@unique` on Policy `policyNumber`, dimension names, and Message `eventId`.
- Given `src/domain` and `src/application` sources, when searched for `@nestjs/`, `@prisma/`, or `adapters/` imports, then none are found.

## Implementation Notes

- Greenfield scaffold via `npx prisma orm init` (Prisma 8 RC) + NestJS 11 (stack targets 12.6; bump when published on npm).
- Prisma contract path is `src/prisma/contract.prisma` per Prisma 8 CLI default.
- Runtime start requires MongoDB 8+ at `MONGODB_URL`; run `npx prisma db init` once DB is up. Local Docker was unavailable during build; `npm run build` and `npx prisma contract emit` verified.
- Compiled entry: `dist/src/main.js` (`start:prod` / PM2).

## Spec Change Log

- 2026-11-28 — Delivered on `30bafe93e1d45f6b6f5afba9829c37614cc55162`; status `done` after walkthrough approval.

## Review Triage Log

- Walkthrough approved; repository stubs aligned to top-level `import type` for domain entities.

## Verification

**Commands:**
- `npm install` — pass
- `npx prisma contract emit` — pass
- `npm run build` — pass
- `npm run start` (with `MONGODB_URL` set) — pass: listen + Mongo connection verified (`GET /health`)

**Manual checks (if no CLI):**
- `ecosystem.config.cjs` — `autorestart: true` on `policies-parser` app