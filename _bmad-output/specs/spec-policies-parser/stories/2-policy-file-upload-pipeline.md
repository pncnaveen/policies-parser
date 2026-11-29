---
title: 'Policy file upload pipeline'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 1
baseline_commit: '698d7d04de3e4a18da18e8c29a195b673b4c08b3'
context:
  - ../../stack.md
  - ../../column-mapping.md
  - ../../../planning-artifacts/architecture/architecture-policies-parser-2026-11-27/ARCHITECTURE-SPINE.md
  - ../../../planning-artifacts/prds/prd-policies-parser-2026-11-27/prd.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 1 scaffold has persistence ports but no CAP-1 endpoint; Support Specialists cannot ingest Policy Files, and FR-1–FR-3a are unimplemented.

**Approach:** Add `POST /policies/upload` with multipart file (any field name), extension gate on main thread, and `UploadPolicies` use case that awaits an outbound `UploadPipelineWorker` running parse → validate → persist entirely in `worker_threads` (AD-2/AD-3) with worker-scoped Prisma writes; success body remains plain text; client errors and server faults return JSON per `api-surface.md`.

## Boundaries & Constraints

**Always:** Domain/application stay free of `@nestjs/*`, `@prisma/*`, and `src/adapters/*`. Validate entire file before any write; FR-3a and `missing required column` leave store unchanged. Case-insensitive headers per `column-mapping.md`; skip rows with empty `policy_number` or empty `firstname`; duplicate `policy_number` excluded from count; first `firstname` creates User (no later User mutation). Main thread only dispatches worker.

**Never:** Search/aggregate/message/CPU features (stories 3–5). JSON on upload **success** (success stays plain text). Parse or persist on main thread.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Happy path | Empty DB + valid CSV/TSV/XLSX | `201` + `{count} policies uploaded` | N/A |
| SM oracle | `data-sheet.csv` on empty DB | `1198 policies uploaded` | N/A |
| Re-upload | Same file after full insert | `0 policies uploaded` | N/A |
| Bad extension | `.txt` file | `400` JSON `invalid file type` | No writes |
| Missing header | Mapped column absent (case-insensitive) | `400` JSON `missing required column` | No writes |
| Bad required date | Non-skipped row with empty/bad `dob`/`policy_start_date`/`policy_end_date` | `400` JSON `invalid date value` | No writes |
| Server fault | Worker/runtime failure | `500` JSON `Internal server error` | No writes |
| Skip row | Empty policy number or firstname | Row omitted from count | File may still succeed |

</frozen-after-approval>

## Code Map

- `src/app.module.ts` — wire upload HTTP module + use case providers.
- `src/prisma/db.ts` — add `createDb(url)` factory for worker-scoped client; keep singleton for main thread.
- `src/application/ports/outbound/upload-pipeline-worker.port.ts` — worker dispatch port.
- `src/application/ports/outbound/policy-upload-persistence.port.ts` — upload-time read/write port (worker only).
- `src/application/use-cases/upload-policies.use-case.ts` — awaits worker; no parsing.
- `src/domain/policy-file/` — canonical columns, header map, date parse, row validation, persist orchestration (pure TS).
- `src/adapters/outbound/upload-worker/` — `worker_threads` adapter, worker entry, file parsers (CSV/TSV/XLSX via `xlsx`).
- `src/adapters/outbound/persistence/prisma/worker-policy-upload.repository.ts` — implements upload persistence with Prisma `where`/`create`.
- `src/adapters/inbound/http/health/` — `HealthModule` + `GET /health`.
- `src/adapters/inbound/http/policies/` — `PoliciesModule`, controller, `POST /policies/upload` (shared module with read APIs).
- `package.json` — `xlsx`, `tsx` (unit tests), `@types/express` (controller `Response` typing).

## Tasks & Acceptance

**Execution:**
- [x] `package.json` — add `xlsx` — SheetJS parse for CSV/TSV/XLSX per stack.md.
- [x] `src/domain/policy-file/*` — header mapping, validation, ingest orchestration — AD-2 pure domain/application logic.
- [x] `src/application/ports/outbound/policy-upload-persistence.port.ts` — upload CRUD/find port.
- [x] `src/application/ports/outbound/upload-pipeline-worker.port.ts` — worker RPC port.
- [x] `src/application/use-cases/upload-policies.use-case.ts` — CAP-1 application service.
- [x] `src/adapters/outbound/upload-worker/*` — worker_threads pipeline + parsers.
- [x] `src/adapters/outbound/persistence/prisma/worker-policy-upload.repository.ts` — worker Prisma adapter.
- [x] `src/adapters/inbound/http/policies/*` — HTTP CAP-1 + module.
- [x] `src/adapters/inbound/http/health/*` — health probe module (composition root only imports modules).
- [x] `src/app.module.ts` — import `HealthModule` + `PoliciesModule`.

**Acceptance Criteria:**
- Given empty MongoDB, when `POST /policies/upload` with project-root `data-sheet.csv`, then response is `1198 policies uploaded`.
- Given policies already stored, when the same file is uploaded again, then response is `0 policies uploaded`.
- Given `.txt`, missing mapped header, or bad required date file, when upload is attempted, then HTTP 400 JSON with the same `error` message strings as before and policy count unchanged.
- Given `src/domain` and `src/application`, when scanned for forbidden imports, then none match story 1 rules.
- Given upload request, when handled, then parsing/validation/persistence occur only inside worker thread (main awaits single result).

## Implementation Notes

- Worker `workerData.buffer` arrives as `Uint8Array`; parsers normalize via `Buffer.from` before UTF-8 decode.
- `data-sheet.csv` is not in the repo; SM-1 (`1198 policies uploaded`) needs that file at project root when you run integration proof.
- Domain unit tests live under `test/domain/policy-file/`; adapter tests under `test/adapters/`; `npm run test:unit` uses `tsx` + `node:test` (7 cases pass).
- XLSX/CSV date columns: `spreadsheet-date-cell.ts` normalizes SheetJS cells to `YYYY-MM-DD` before domain `parseCalendarDate`.
- Post-review: HTTP adapters split into `health/` and `policies/` (controller + module per folder); `@types/express` added so `import type { Response } from 'express'` resolves in the upload controller.
- `parse-policy-file.ts` — single SheetJS read path; `FS` `,` / tab for CSV/TSV.
- Upload worker tears down Prisma with `workerDb.close()` in `finally` after persist.

## Spec Change Log

- 2026-11-28 — Parse path unified on SheetJS for `.csv`, `.tsv`, and `.xlsx` (extension selects `FS` or first sheet). PRD FR-1, addendum, stack, ARCHITECTURE-SPINE AD-3 aligned; removed hand-rolled CSV/TSV line parser.
- 2026-11-28 — Upload success HTTP status `201` (was PRD `200`); worker upload calls `workerDb.close()` in `finally` after persist.
- 2026-11-28 — Delivered on `1a9310c9a64419f34b1ab40403ad8f062a738c05`; status `done` after user upload test (XLSX date path verified).
- 2026-11-28 — Upload client/server errors return JSON `{ error, status }`; success body unchanged (plain text). `500` message standardized to `Internal server error` (was `upload failed`).

## Review Triage Log

| Finding | Verdict | Route |
|---------|---------|-------|
| `test:unit` ran 0 tests (tests excluded from build) | high | **patched** — `test:unit` runs via `tsx` (`node --import tsx --test …`); 2 tests pass |
| `import type { Response } from 'express'` — no typings | medium | **patched** — devDependency `@types/express` |
| Flat `http/*.controller` layout | low | **patched** — `http/health/` and `http/policies/` each own module + controller |
| Worker exit 0 without message hangs HTTP | medium | **patched** — adapter rejects empty exit |
| Worker `.catch` mapped all errors to `invalid date value` | medium | **patched** — log + `process.exit(1)`; controller `try/catch` → `500 upload failed` |
| No HTTP/integration tests for CAP-1 | medium | defer |
| `data-sheet.csv` oracle missing from repo | low | defer (documented) |
| Mid-batch persist partial on DB error (no Mongo tx) | maybe-false | defer — AD-2 is validate-then-persist; catastrophic DB errors are ops edge |
| Empty multipart → `invalid file type` | low | defer |
| XLSX non-ISO date strings | low | **patched** — adapter `spreadsheetDateCellToIso` on date columns only |

## Verification

**Commands:**
- `npm install` — pass
- `npm run build` — pass (worker entry compiled to `dist/`)
- `curl.exe -F "file=@data-sheet.csv" http://localhost:3000/policies/upload` — pending full oracle file in repo; mini CSV smoke returned `1 policies uploaded` then `0` on re-upload
- `npm run test:unit` — pass (date parse, FR-3 skip row, FR-3a bad date, spreadsheet date cells)
- Manual XLSX upload — pass (user-verified)

**Manual checks (if no CLI):**
- Confirm worker script path resolves from compiled `dist/` when Nest runs `start:prod`.