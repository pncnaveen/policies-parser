---
title: 'Scheduled message delivery'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'dispatch'
baseline_commit: '878098b678117dc693f1b717f47b4e3229c5cc33'
context:
  - ../../stack.md
  - ../../api-surface.md
  - ../../../planning-artifacts/architecture/architecture-policies-parser-2026-11-27/ARCHITECTURE-SPINE.md
  - ../../../planning-artifacts/prds/prd-policies-parser-2026-11-27/prd.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 1 wired Event/Message persistence stubs only; Support Specialists cannot schedule deferred messages (CAP-4, FR-6–FR-8, AD-5).

**Approach:** Add `POST /message` with `accept-message.use-case.ts` (UTC minute validation via injectable clock, Events-only insert on accept), extend event/message outbound ports and Prisma repos for create + delivery reads/writes, and register a single in-process `EventDeliveryWorker` in a scheduler module on a 60s interval that claims due Events, inserts at most one Messages row per `eventId`, and marks Events `saved`.

## Boundaries & Constraints

**Always:** Domain/application stay free of `@nestjs/*`, `@prisma/*`, and `src/adapters/*`. Request body `{ "message", "date": "YYYY-MM-DD", "time": "HH:mm" }` (UTC, no seconds). Non-empty trimmed `message` (whitespace-only counts as invalid); `time` exactly `HH:mm`. Injectable **UtcClock** port supplies `now` for POST validation and the delivery worker (AD-9). POST: reject when schedule UTC minute is strictly before current UTC minute → HTTP `400` JSON `{ "message": "mentioned date and time is already past", "status": 400 }`; bad/missing fields, empty/whitespace message, or unreadable calendar/datetime → `400` JSON `{ "message": "Invalid date and time", "status": 400 }` with no Event. Accept when schedule minute is not before current UTC minute → HTTP `200` JSON `{ "message": "Message received and will be stored on the mentioned date and time", "status": 200 }` and one `pending` Event only (no Messages row until worker sees schedule minute ≤ now). Worker every 60s (serialized ticks: skip if prior tick still running): select Events with `scheduleAt` minute ≤ current UTC minute and `status` not `saved` (including `pending` and due `processing` reclaim only when `scheduleAt` minute ≤ now); claim `processing`; delivery order claim → if `existsByEventId` skip insert → insert Messages else → set `saved`. Plain JSON bodies for message endpoint successes and failures; unhandled faults → `500` JSON `{ "message": "Internal server error", "status": 500 }` (same pattern as story 3 policies errors, `message` field instead of `error`).

**Never:** CPU monitor (story 5). Message list/search/cancel APIs. Second delivery worker instance or worker registration outside the scheduler module.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Accept schedule | Valid body, schedule minute not before now UTC | `200` JSON success; Event `pending`; no Messages until worker minute ≤ schedule | N/A |
| Accept current minute | Schedule minute = current UTC minute | `200` + Event; delivery only after worker sees minute ≤ now (no early Messages) | N/A |
| Past schedule | Schedule minute &lt; now UTC | `400` JSON `mentioned date and time is already past` | No Event |
| Invalid payload | Missing/bad date/time, empty/whitespace message, seconds in time, invalid calendar (leap/rollover) | `400` JSON `Invalid date and time` | No Event |
| Due delivery | Event `pending`, schedule minute reached | Within ≤2 min of minute start: Messages row + Event `saved` | Idempotent if Message exists |
| Crash mid-claim | Event `processing`, due, no Message | Next tick reclaims; one Message max | Unique `eventId` |
| Restart before due | Event `pending` in Mongo | After restart, delivery same minute window (FR-8) | N/A |
| Server fault | Persistence/runtime error on POST | `500` JSON `Internal server error` | No partial Event |

</frozen-after-approval>

## Code Map

- `src/domain/entities/event.ts`, `message.ts` — existing domain types; status union already matches AD-5.
- `src/prisma/contract.prisma` — Event/Message models and indexes (no schema change expected).
- `src/application/ports/outbound/utc-clock.port.ts` (new) — `now(): Date` for tests and worker/accept (real impl in adapter).
- `src/application/ports/outbound/event-persistence.port.ts`, `message-persistence.port.ts` — **extend only**; keep existing `count`/`findAll` unless unused; add `insertPending`, `findDueForDelivery(now)`, `markProcessing`, `markSaved`, `insertDelivered`, `existsByEventId`.
- `src/application/ports/outbound/persistence.tokens.ts` — add `UTC_CLOCK` token if needed.
- `src/adapters/outbound/persistence/prisma/repositories/event.repository.ts`, `message.repository.ts` — implement new port methods; map via `mappers.ts`; use-case injection via persistence tokens (story 3 pattern).
- `src/domain/scheduling/` (new) — pure parse/validate/UTC minute helpers; invalid calendar cases covered in `test/domain/scheduling/`.
- `src/application/use-cases/accept-message.use-case.ts` (new) — CAP-4 accept path.
- `src/application/use-cases/deliver-due-events.use-case.ts` (new) — one tick of AD-5 delivery logic.
- `src/adapters/outbound/scheduler/event-delivery-worker.adapter.ts`, `scheduler.module.ts` (new) — 60s interval, serialized ticks, `OnModuleInit`/`OnModuleDestroy`; **only** place worker is registered.
- `src/adapters/inbound/http/messages/messages.controller.ts`, `messages-api-response.ts` (new), `messages.module.ts` (new) — `POST /message` JSON bodies.
- `src/app.module.ts` — import `MessagesModule` and `SchedulerModule` (once each).
- `test/` — domain schedule tests; unit tests for deliver idempotency (mock ports); controller/unit tests for exact JSON `message` strings and `status` codes.

## Tasks & Acceptance

**Execution:**
- [x] `src/application/ports/outbound/utc-clock.port.ts` + system clock adapter — inject into accept and deliver use cases.
- [x] `src/domain/scheduling/` — UTC minute parse/validate from POST body fields.
- [x] Extend event/message persistence ports + Prisma repos (extend only; retain stubs).
- [x] `accept-message.use-case.ts` — FR-7; insert pending Event only.
- [x] `deliver-due-events.use-case.ts` — claim → exists check → insert/skip → `saved`.
- [x] `event-delivery-worker.adapter.ts` + `scheduler.module.ts` — 60s interval, serialize in-flight ticks.
- [x] `messages.controller.ts` + helpers + `messages.module.ts`; `app.module.ts` imports scheduler module only for worker.
- [x] Unit tests: schedule/calendar edge cases, delivery idempotency, controller JSON bodies.

**Acceptance Criteria:**
- Given valid body and schedule minute not before current UTC minute, when `POST /message`, then `200` JSON with PRD success `message` and `status: 200`, exactly one `pending` Event, zero Messages rows until delivery tick.
- Given schedule minute strictly before current UTC minute, when `POST /message`, then `400` JSON with `mentioned date and time is already past` and no Event.
- Given invalid/missing date, time, empty/whitespace message, or invalid calendar date, when `POST /message`, then `400` JSON `Invalid date and time` and no Event.
- Given accepted Event and worker sees schedule minute ≤ now, when delivery runs, then one Messages row with matching `eventId` and text, Event `saved`, within 2 minutes of schedule minute start under normal uptime.
- Given Event `pending` after process restart before delivery, when worker runs after restart, then Messages row within 2 minutes of availability (FR-8).
- Given Message row already exists for `eventId`, when worker retries, then no duplicate Messages row; Event ends `saved`.
- Given unhandled server error on `POST /message`, when request fails, then `500` JSON `Internal server error`.

## Design Notes

`Messages.eventId` stores the string form of the Event `_id`. Per-event delivery order: claim (`processing`) → if `existsByEventId` then skip insert → else `insertDelivered` → `markSaved`.

## Verification

**Commands:**
- `npm run build` — pass
- `npm run test:unit` — pass (schedule, delivery, messages JSON contract tests)

**Manual checks:**
- Accept message 2–3 minutes ahead; confirm Event only; after schedule minute, confirm Messages row within 2 minutes.
- Optional: restart server after accept, before delivery; confirm delivery still occurs (FR-8).

## Implementation Notes

## Spec Change Log

- 2026-11-29 — PRD message copy: success and past responses include “date and time” (`api-surface.md`, PRD, ARCHITECTURE-SPINE).
- 2026-11-29 — Review revisions: UtcClock port, scheduler-only worker with serialized ticks, due-only `processing` reclaim, JSON `{ message, status }` for message HTTP (`api-surface.md`, PRD §5, ARCHITECTURE-SPINE AD-6 updated), AC aligned to schedule minute not before now.

## Review Triage Log

- Self-review (2026-11-29): no verified `high`/`medium`/`low` findings after implementation review; matrix rows covered by unit tests; nothing deferred.