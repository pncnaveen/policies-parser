import assert from 'node:assert/strict';
import test from 'node:test';
import type { EventPersistencePort } from '../../src/application/ports/outbound/event-persistence.port.js';
import type { MessagePersistencePort } from '../../src/application/ports/outbound/message-persistence.port.js';
import type { UtcClockPort } from '../../src/application/ports/outbound/utc-clock.port.js';
import { DeliverDueEventsUseCase } from '../../src/application/use-cases/deliver-due-events.use-case.js';
import type { ScheduledEvent } from '../../src/domain/entities/event.js';

test('delivers due pending event once', async () => {
  const due: ScheduledEvent = {
    id: 'evt-a',
    message: 'hello',
    scheduleAt: new Date('2030-01-01T10:00:00.000Z'),
    status: 'pending',
  };
  const events: EventPersistencePort = {
    ready: true as const,
    count: async () => 0,
    findAll: async () => [],
    insertPending: async () => due,
    findDueForDelivery: async () => [due],
    markProcessing: async () => {},
    markSaved: async () => {},
  };
  const delivered: string[] = [];
  const messages: MessagePersistencePort = {
    ready: true as const,
    count: async () => 0,
    findAll: async () => [],
    existsByEventId: async () => false,
    insertDelivered: async (eventId) => {
      delivered.push(eventId);
    },
  };
  const clock: UtcClockPort = {
    now: () => new Date('2030-01-01T10:00:30.000Z'),
  };
  await new DeliverDueEventsUseCase(events, messages, clock).execute();
  assert.deepEqual(delivered, ['evt-a']);
});

test('skips insert when message already exists (idempotent)', async () => {
  const due: ScheduledEvent = {
    id: 'evt-b',
    message: 'again',
    scheduleAt: new Date('2030-01-01T11:00:00.000Z'),
    status: 'processing',
  };
  const events: EventPersistencePort = {
    ready: true as const,
    count: async () => 0,
    findAll: async () => [],
    insertPending: async () => due,
    findDueForDelivery: async () => [due],
    markProcessing: async () => {},
    markSaved: async () => {},
  };
  let insertCalls = 0;
  const messages: MessagePersistencePort = {
    ready: true as const,
    count: async () => 0,
    findAll: async () => [],
    existsByEventId: async () => true,
    insertDelivered: async () => {
      insertCalls += 1;
    },
  };
  const clock: UtcClockPort = {
    now: () => new Date('2030-01-01T11:05:00.000Z'),
  };
  await new DeliverDueEventsUseCase(events, messages, clock).execute();
  assert.equal(insertCalls, 0);
});