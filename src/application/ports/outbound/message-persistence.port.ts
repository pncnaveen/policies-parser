import type { DeliveredMessage } from '../../../domain/entities/message.js';

export interface MessagePersistencePort {
  readonly ready: true;
  count(): Promise<number>;
  findAll(): Promise<DeliveredMessage[]>;
  existsByEventId(eventId: string): Promise<boolean>;
  insertDelivered(
    eventId: string,
    message: string,
    insertedAt: Date,
  ): Promise<void>;
}