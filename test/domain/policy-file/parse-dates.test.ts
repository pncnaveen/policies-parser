import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCalendarDate } from '../../../src/domain/policy-file/parse-dates.js';

test('parseCalendarDate accepts ISO YYYY-MM-DD', () => {
  const d = parseCalendarDate('2019-07-01');
  assert.ok(d);
  assert.equal(d!.toISOString().slice(0, 10), '2019-07-01');
});

test('rejects non-ISO and invalid calendar dates', () => {
  assert.equal(parseCalendarDate('2/11/60'), null);
  assert.equal(parseCalendarDate('2020-02-30'), null);
  assert.equal(parseCalendarDate('not-a-date'), null);
});