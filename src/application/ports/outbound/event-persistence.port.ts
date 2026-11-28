import type { ScheduledEvent } from '../../../domain/entities/event.js';

export interface EventPersistencePort {
  readonly ready: true;
  count(): Promise<number>;
  findAll(): Promise<ScheduledEvent[]>;
}