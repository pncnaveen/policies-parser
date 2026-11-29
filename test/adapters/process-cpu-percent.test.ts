import assert from 'node:assert/strict';
import test from 'node:test';
import {
  processCpuUtilizationPercent,
  type CpuUsageSample,
} from '../../src/adapters/outbound/monitor/process-cpu-percent.js';

const sample = (
  user: number,
  system: number,
  wallMs: number,
): CpuUsageSample => ({
  usage: { user, system },
  wallMs,
});

test('0% when no CPU time elapsed', () => {
  const prev = sample(1_000_000, 0, 0);
  const next = sample(1_000_000, 0, 60_000);
  assert.equal(processCpuUtilizationPercent(prev, next), 0);
});

test('50% when half of wall time is CPU time', () => {
  const prev = sample(0, 0, 0);
  const next = sample(30_000_000, 0, 60_000);
  assert.equal(processCpuUtilizationPercent(prev, next), 50);
});

test('includes system CPU time in utilization', () => {
  const prev = sample(0, 0, 0);
  const next = sample(0, 30_000_000, 60_000);
  assert.equal(processCpuUtilizationPercent(prev, next), 50);
});

test('70% does not exceed threshold boundary (strict > 70)', () => {
  const prev = sample(0, 0, 0);
  const next = sample(42_000_000, 0, 60_000);
  assert.equal(processCpuUtilizationPercent(prev, next), 70);
});

test('strictly above 70% when CPU exceeds threshold', () => {
  const prev = sample(0, 0, 0);
  const next = sample(42_100_000, 0, 60_000);
  assert.ok(processCpuUtilizationPercent(prev, next) > 70);
});

test('0% when wall clock does not advance', () => {
  const prev = sample(0, 0, 100);
  const next = sample(5_000_000, 0, 100);
  assert.equal(processCpuUtilizationPercent(prev, next), 0);
});