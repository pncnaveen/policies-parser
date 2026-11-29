import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMessageSchedule } from '../../../src/domain/scheduling/parse-message-schedule.js';

test('accepts valid UTC schedule at minute resolution', () => {
  const parsed = parseMessageSchedule({
    message: 'hello',
    date: '2030-06-15',
    time: '14:05',
  });
  assert.ok(parsed);
  assert.equal(parsed!.message, 'hello');
  assert.equal(parsed!.scheduleAt.toISOString(), '2030-06-15T14:05:00.000Z');
});

test('rejects whitespace-only message', () => {
  assert.equal(
    parseMessageSchedule({ message: '   ', date: '2030-06-15', time: '14:05' }),
    null,
  );
});

test('rejects seconds in time', () => {
  assert.equal(
    parseMessageSchedule({
      message: 'hi',
      date: '2030-06-15',
      time: '14:05:00',
    }),
    null,
  );
});

test('rejects invalid calendar dates', () => {
  assert.equal(
    parseMessageSchedule({
      message: 'hi',
      date: '2020-02-30',
      time: '10:00',
    }),
    null,
  );
  assert.equal(
    parseMessageSchedule({
      message: 'hi',
      date: 'not-a-date',
      time: '10:00',
    }),
    null,
  );
});

test('rejects missing fields', () => {
  assert.equal(parseMessageSchedule({ message: 'hi' }), null);
  assert.equal(
    parseMessageSchedule({ message: 'hi', date: '2030-01-01' }),
    null,
  );
});