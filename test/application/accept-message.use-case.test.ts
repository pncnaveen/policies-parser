import assert from 'node:assert/strict';
import test from 'node:test';
import type { EventPersistencePort } from '../../src/application/ports/outbound/event-persistence.port.js';
import type { UtcClockPort } from '../../src/application/ports/outbound/utc-clock.port.js';
import { AcceptMessageUseCase } from '../../src/application/use-cases/accept-message.use-case.js';
import type { ScheduledEvent } from '../../src/domain/entities/event.js';

const stubEvents = (): EventPersistencePort & {
  inserted: Array<{ message: string; scheduleAt: Date }>;
} => {
  const inserted: Array<{ message: string; scheduleAt: Date }> = [];
  return {
    ready: true as const,
    count: async () => 0,
    findAll: async () => [],
    insertPending: async (message, scheduleAt) => {
      inserted.push({ message, scheduleAt });
      return {
        id: 'evt-1',
        message,
        scheduleAt,
        status: 'pending',
      } satisfies ScheduledEvent;
    },
    findDueForDelivery: async () => [],
    markProcessingByIds: async () => {},
    markSaved: async () => {},
    inserted,
  };
};

test('accepts schedule at current UTC minute', async () => {
  const now = new Date('2030-03-10T09:30:45.123Z');
  const events = stubEvents();
  const clock: UtcClockPort = { now: () => now };
  const useCase = new AcceptMessageUseCase(events, clock);
  const result = await useCase.execute({
    message: 'note',
    date: '2030-03-10',
    time: '09:30',
  });
  assert.equal(result.outcome, 'accepted');
  assert.equal(events.inserted.length, 1);
});

test('propagates persistence errors for HTTP 500 handling', async () => {
  const events: EventPersistencePort = {
    ready: true as const,
    count: async () => 0,
    findAll: async () => [],
    insertPending: async () => {
      throw new Error('db');
    },
    findDueForDelivery: async () => [],
    markProcessingByIds: async () => {},
    markSaved: async () => {},
  };
  const clock: UtcClockPort = {
    now: () => new Date('2030-03-10T09:30:00.000Z'),
  };
  const useCase = new AcceptMessageUseCase(events, clock);
  await assert.rejects(
    () =>
      useCase.execute({
        message: 'note',
        date: '2030-03-10',
        time: '09:30',
      }),
    /db/,
  );
});

test('rejects schedule minute strictly before now', async () => {
  const now = new Date('2030-03-10T09:31:00.000Z');
  const events = stubEvents();
  const clock: UtcClockPort = { now: () => now };
  const useCase = new AcceptMessageUseCase(events, clock);
  const result = await useCase.execute({
    message: 'late',
    date: '2030-03-10',
    time: '09:30',
  });
  assert.equal(result.outcome, 'past');
  assert.equal(events.inserted.length, 0);
});