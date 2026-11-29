import { Injectable } from '@nestjs/common';
import type { MessagePersistencePort } from '../../../../../application/ports/outbound/message-persistence.port.js';
import type { DeliveredMessage } from '../../../../../domain/entities/message.js';
import { db } from '../../../../../prisma/db.js';
import { mapMessage } from '../mappers.js';

@Injectable()
export class PrismaMessageRepository implements MessagePersistencePort {
  readonly ready = true as const;

  async count(): Promise<number> {
    return (await db.orm.messages.all()).length;
  }

  async findAll(): Promise<DeliveredMessage[]> {
    const rows = await db.orm.messages.all();
    return rows.map(mapMessage);
  }

  async existsByEventId(eventId: string): Promise<boolean> {
    const row = await db.orm.messages.where({ eventId }).first();
    return row !== null;
  }

  async insertDelivered(
    eventId: string,
    message: string,
    insertedAt: Date,
  ): Promise<void> {
    await db.orm.messages.create({
      eventId,
      message,
      insertedAt,
    });
  }
}