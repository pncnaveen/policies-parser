---
title: 'Policy search and user aggregation'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'dispatch'
baseline_commit: '8fa81e46dbc7f6710eaf07ce4063545641a52ac5'
context:
  - ../../stack.md
  - ../../column-mapping.md
  - ../../api-surface.md
  - ../../../planning-artifacts/architecture/architecture-policies-parser-2026-11-27/ARCHITECTURE-SPINE.md
  - ../../../planning-artifacts/prds/prd-policies-parser-2026-11-27/prd.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After CAP-1 upload (story 2), Support Specialists cannot read Policies by Username or list all Users with nested Policies (CAP-2 / CAP-3, FR-4 / FR-5).

**Approach:** Add `GET /policies/search` and `GET /policies/aggregate` with thin Nest controllers, `SearchPoliciesByUsername` and `AggregateUsersWithPolicies` use cases on main-thread Prisma repos, and application-layer JSON mapping (`username` from stored `firstname`, dimension id → name).

## Boundaries & Constraints

**Always:** Domain/application stay free of `@nestjs/*`, `@prisma/*`, and `src/adapters/*`. Case-sensitive `username` query match. Unknown user → `404` JSON `{ error: "user not found", status: 404 }`. Missing `username` → `400` JSON `{ error: "username is required", status: 400 }`. Search/aggregate server faults → `500` JSON `{ error: "Internal server error", status: 500 }`. Aggregate blank gender → `null`. Aggregate success → JSON `{ items, page, limit, total }` per `api-surface.md`. CAP-3 read uses one users aggregation (`$lookup` + pagination) in the user adapter.

**Never:** Upload worker changes; message/CPU (stories 4–5).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Search hit | Known `username` | `200` JSON policies with FR-4 fields | N/A |
| Search miss | Unknown `username` | `404` JSON `user not found` | JSON error body |
| Search param missing | No `username` query | `400` JSON `username is required` | JSON error body |
| Case mismatch | Wrong case vs stored firstname | `404` JSON `user not found` | JSON error body |
| Aggregate empty DB | No users | `200` + `{ items: [], page, limit, total: 0 }` | N/A |
| Aggregate page | `page`/`limit` omitted | `200`; defaults `page=1`, `limit=50` | N/A |
| Aggregate pagination | Valid `page`/`limit` | `200`; `items` length ≤ `limit`; stable `firstname` sort | N/A |
| Aggregate bad page | `page` &lt; 1 or non-integer | `400` JSON `page must be a positive integer` | JSON error body |
| Aggregate bad limit | `limit` &lt; 1, &gt; 200, or non-integer | `400` JSON limit range message | JSON error body |
| Aggregate failure | Persistence/runtime error | `500` JSON `Internal server error` | JSON error body |
| Blank gender | User gender `''` in store | `gender: null` in aggregate item | N/A |

</frozen-after-approval>

## Code Map

- `src/application/read-models/policy-response.ts` — FR-4/FR-5 response types.
- `src/application/policy-read/map-policies-for-api.ts` — pure mapping + gender normalization.
- `src/application/use-cases/search-policies-by-username.use-case.ts` — CAP-2.
- `src/application/use-cases/aggregate-users-with-policies.use-case.ts` — CAP-3.
- `src/application/ports/outbound/*-persistence.port.ts` — `findByFirstname`, `findByUserIdWithDimensionNames`, `findAllForAggregate(page)`.
- `src/adapters/outbound/persistence/prisma/user-aggregate.pipeline.ts` — CAP-3 aggregation stages.
- `src/adapters/outbound/persistence/prisma/repositories/*` — ORM search reads + raw aggregate for CAP-3.
- `src/adapters/inbound/http/policies/policies.controller.ts`, `policies-api-error.ts`, `policies.module.ts` — HTTP + module wiring (upload + read).
- `src/app.module.ts` — import `PoliciesModule`.

## Tasks & Acceptance

**Execution:**
- [x] Extend user/policy persistence ports and Prisma repos for read paths.
- [x] Application mapping + search/aggregate use cases.
- [x] `PoliciesController` + `PoliciesModule` (+ shared JSON error helper).
- [x] Wire module in `app.module.ts`.
- [x] Unit tests for API mapping (gender blank → null, policy field shape).

**Acceptance Criteria:**
- Given stored policies for `Alice`, when `GET /policies/search?username=Alice`, then `200` and JSON array of that user's policies only.
- Given unknown username, when search, then `404` and JSON `{ error: "user not found", status: 404 }`.
- Given missing `username`, when search, then `400` and JSON `{ error: "username is required", status: 400 }`.
- Given stored users and policies, when `GET /policies/aggregate?page=1&limit=50`, then `200` with `items` (each user once, `count`, nested `policies`, dimension names), `total` equal to user count in store.
- Given invalid `page` or `limit`, when aggregate, then `400` JSON error.
- Given user with blank gender, when aggregate, then `gender` is `null`.

## Verification

**Commands:**
- `npm run build` — pass
- `npm run test:unit` — pass (15 tests)

**Manual:** Search and paginated aggregate against running server — pass (user-verified after upload smoke data).

## Spec Change Log

- 2026-11-28 — Search/aggregate errors: JSON `{ error, status }`; unknown username `404 user not found` (was `200 []`); unified `PoliciesModule`/`PoliciesController` with upload.
- 2026-11-29 — CAP-3: paginated aggregate body; users aggregation pipeline; search policy read via ORM include; removed unused `findAllWithDimensionNames`; user `total` via `$count`.
- 2026-11-29 — Delivered on `e206439e3679ee56f37eb5aa04a5f744bc1bfa08`; status `done` after user manual search/aggregate verification.