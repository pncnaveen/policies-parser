import type { ScheduledEvent } from '../../../domain/entities/event.js';

export interface EventPersistencePort {
  readonly ready: true;
  count(): Promise<number>;
  findAll(): Promise<ScheduledEvent[]>;
  insertPending(message: string, scheduleAt: Date): Promise<ScheduledEvent>;
  findDueForDelivery(now: Date): Promise<ScheduledEvent[]>;
  markProcessingByIds(eventIds: string[]): Promise<void>;
  markSaved(eventId: string): Promise<void>;
}