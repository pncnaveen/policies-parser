---
title: 'CPU utilization watchdog'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'oneshot'
baseline_commit: 'f11be329a9255dc2c192cdd27cf688ea39da2ff1'
context:
  - ../../stack.md
  - ../../../planning-artifacts/architecture/architecture-policies-parser-2026-11-27/ARCHITECTURE-SPINE.md
  - ../../../planning-artifacts/prds/prd-policies-parser-2026-11-27/prd.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** No CAP-5 / FR-9 watchdog; the process never exits under high main-thread CPU, so PM2 autorestart and data-survival guarantees are untested.

**Approach:** Add outbound `CpuMonitorAdapter` under `src/adapters/outbound/monitor/` with a 60s interval: sample **main process** CPU via `process.cpuUsage()` delta over wall time (not worker isolates); one reading **strictly > 70%** calls `process.exit(1)`. Register `MonitorModule` in `AppModule`. Document PM2 `autorestart` in `ecosystem.config.cjs` and README ops notes.

</frozen-after-approval>

## Implementation Notes

- Added `process-cpu-percent.ts` (pure delta/sample helpers + constants), `CpuMonitorAdapter` (60s interval, `process.exit(1)` when percent > 70), `MonitorModule` wired in `AppModule`.
- CPU formula: `(delta user+system µs) / (wall ms × 1000) × 100` per PRD instantaneous process sample over each 60s window.
- PM2 ops documented in `ecosystem.config.cjs` header and `README.md`.
- `npm run test:unit` and `npm run build` pass.

## Review Triage Log

- SM-5 e2e (CPU exit + PM2 + search) — **defer**: manual/ops validation per story invoke_dev; no integration harness for PM2 in CI.
- CpuMonitorAdapter timer/exit tests — **defer**: logic is thin wrapper; threshold math covered in unit tests.
- PM2 crash-loop guards — **defer**: out of MVP scope; note in reconcile-brief only.
- Env-tunable threshold — **false**: AD-7 fixed 70%; SM-C2 forbids raising it.
- Abrupt `process.exit` vs graceful shutdown — **false**: FR-9 requires hard stop; documented in README.
- Multi-core >100% readings — **low** rejected: formula matches single-process share of wall time; 70% threshold unchanged.
- Pre-exit logging — **patch**: `console.error` with measured percent before exit.