import { Injectable } from '@nestjs/common';
import type { EventPersistencePort } from '../../../../../application/ports/outbound/event-persistence.port.js';
import type { ScheduledEvent } from '../../../../../domain/entities/event.js';
import { db } from '../../../../../prisma/db.js';
import { mapEvent } from '../mappers.js';

@Injectable()
export class PrismaEventRepository implements EventPersistencePort {
  readonly ready = true as const;

  async count(): Promise<number> {
    return (await db.orm.events.all()).length;
  }

  async findAll(): Promise<ScheduledEvent[]> {
    const rows = await db.orm.events.all();
    return rows.map(mapEvent);
  }

  async insertPending(
    message: string,
    scheduleAt: Date,
  ): Promise<ScheduledEvent> {
    const created = await db.orm.events.create({
      message,
      scheduleAt,
      status: 'pending',
    });
    return mapEvent(created);
  }

  async findDueForDelivery(now: Date): Promise<ScheduledEvent[]> {
    const pending = await db.orm.events.where({ status: 'pending' }).all();
    const processing = await db.orm.events
      .where({ status: 'processing' })
      .all();
    const combined = [...pending, ...processing];
    const nowMinute = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
    );
    return combined
      .map(mapEvent)
      .filter((event) => {
        const scheduleMinute = Date.UTC(
          event.scheduleAt.getUTCFullYear(),
          event.scheduleAt.getUTCMonth(),
          event.scheduleAt.getUTCDate(),
          event.scheduleAt.getUTCHours(),
          event.scheduleAt.getUTCMinutes(),
        );
        return scheduleMinute <= nowMinute;
      });
  }

  async markProcessing(eventId: string): Promise<void> {
    await db.orm.events.where({ id: eventId }).update({ status: 'processing' });
  }

  async markSaved(eventId: string): Promise<void> {
    await db.orm.events.where({ id: eventId }).update({ status: 'saved' });
  }
}