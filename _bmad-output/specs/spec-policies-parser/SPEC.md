---
id: SPEC-policies-parser
companions:
  - glossary.md
  - api-surface.md
  - column-mapping.md
  - stack.md
  - ../../planning-artifacts/prds/prd-policies-parser-2026-11-27/addendum.md
  - ../../planning-artifacts/architecture/architecture-policies-parser-2026-11-27/ARCHITECTURE-SPINE.md
  - ../../planning-artifacts/architecture/architecture-policies-parser-2026-11-27/c4-context-container.md
sources:
  - ../../planning-artifacts/prds/prd-policies-parser-2026-11-27/prd.md
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# Policies Parser

## Why

A **mandate to meet** a defined MVP and **a pain to solve** for the Support Specialist: insurance policy books arrive as bulk files, callers are identified by first name only, and operators need reliable HTTP operations without a UI or sign-in. The service must ingest files at scale off the event loop, answer lookup and rollup questions from MongoDB, accept deferred messages with clock precision, and remain operable when the process restarts itself under CPU pressure.

## Capabilities

- **CAP-1**
  - **intent:** A Support Specialist can upload one Policy File (CSV, TSV, or XLSX) and learn how many new Policy rows were stored.
  - **success:** On an empty store, `data-sheet.csv` returns exactly `1198 policies uploaded`; a second upload of the same file returns `0 policies uploaded`; invalid extension, missing required column, or bad required date returns HTTP 400 JSON `{ "error": "<message>", "status": 400 }` with the same `error` strings as before and no partial writes; unhandled failures return HTTP 500 JSON `Internal server error`.

- **CAP-2**
  - **intent:** A Support Specialist can retrieve all Policies for one person using first name as the only lookup key.
  - **success:** Known Username returns HTTP 200 JSON with every linked Policy and correct `YYYY-MM-DD` dates; unknown Username returns HTTP 404 JSON `user not found`; missing `username` query returns HTTP 400 JSON `username is required`; server faults return HTTP 500 JSON `Internal server error`.

- **CAP-3**
  - **intent:** A Support Specialist can retrieve every stored User with a Policy count and the full Policy list per User.
  - **success:** After the reference load, aggregate returns one element per User, each `count` matches its `policies` length, and counts sum to 1198; Users with zero policies appear with `count` 0; blank gender is `null`; server faults return HTTP 500 JSON `Internal server error`.

- **CAP-4**
  - **intent:** A Support Specialist can schedule a non-empty Message for a future UTC minute and have it persisted to Messages on time, including across process restart.
  - **success:** Accept returns the PRD acceptance body and creates a pending Event only; Messages row appears within 2 minutes after the schedule minute begins; restart before delivery still delivers at the original minute (or within 2 minutes after the process is up); past or invalid schedule returns the PRD error with no Event.

- **CAP-5**
  - **intent:** The Server limits runaway CPU by exiting when utilization exceeds a fixed threshold while keeping stored Policies and undelivered Events intact.
  - **success:** One process CPU sample strictly above 70% on the 60-second check terminates the process; an external supervisor restarts it; search and aggregate still return data inserted before exit; pending Events still deliver per CAP-4.

## Constraints

- No authentication, roles, or Support Specialist accounts in v1; reachability of the Server implies permission to call all endpoints.
- Upload parsing, validation, and insert run only inside `worker_threads`; the HTTP handler awaits the worker result; the full file is validated before any Mongo write.
- Policy File column headers match `column-mapping.md` **case-insensitively** (e.g. `Firstname` satisfies `firstname`); a mapped column absent under any casing still yields `missing required column`. Search by `username` remains **case-sensitive** (CAP-2).
- Duplicate `policy_number` rows are skipped and excluded from upload count; first row for a `firstname` creates the User profile; later rows with the same Username must not mutate stored User fields.
- On any data row, empty **or** unreadable `dob`, `policy_start_date`, or `policy_end_date` fails the **entire** upload with HTTP 400 `invalid date value` and no rows from that file (FR-3a; confirmed — not skip-row semantics).
- Schedule times are UTC truncated to minutes; policy dates in API JSON are calendar dates without time of day.
- Success and error HTTP bodies for upload and message endpoints match `api-surface.md` verbatim; JSON field names match FR-4/FR-5.
- Persistence uses MongoDB via Prisma behind repository ports; domain and application layers stay framework-free (see `stack.md` and adopted architecture spine).
- CPU restart is `process.exit` triggered by the monitor adapter, not an in-process soft reset; PM2 (or equivalent documented supervisor) is the expected runtime wrapper.

## Non-goals

- Web UI, sign-in, or post-upload edit/delete of Policies, Users, or dimension entities.
- Message list, search, or cancel APIs; premium or other rollups beyond per-User Policy count.
- Search keys other than first name (`username`); storing unmapped Policy File columns.

## Success signal

On a fresh database, load `data-sheet.csv`, confirm `1198 policies uploaded`, run aggregate and verify per-User counts sum to 1198, re-upload the same file and confirm `0 policies uploaded`, then run search for a Username from the file and confirm Policies match stored data. Secondary checks: scheduled message delivery after optional restart, and search still works after a CPU-driven exit.