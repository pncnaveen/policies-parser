import {
  MongoFieldFilter,
  MongoOrExpr,
} from '@prisma/orm-mongo/query-ast/execution';
import { Injectable } from '@nestjs/common';
import type { EventPersistencePort } from '../../../../../application/ports/outbound/event-persistence.port.js';
import type { ScheduledEvent } from '../../../../../domain/entities/event.js';
import { isUtcMinuteAtOrBeforeNow } from '../../../../../domain/scheduling/utc-minute.js';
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
    const rows = await db.orm.events
      .where(
        new MongoOrExpr([
          MongoFieldFilter.eq('status', 'pending'),
          MongoFieldFilter.eq('status', 'processing'),
        ]),
      )
      .all();
    return rows
      .map(mapEvent)
      .filter((event) => isUtcMinuteAtOrBeforeNow(event.scheduleAt, now));
  }

  async markProcessingByIds(eventIds: string[]): Promise<void> {
    if (eventIds.length === 0) {
      return;
    }
    await db.orm.events
      .where(MongoFieldFilter.in('id', eventIds))
      .updateAll({ status: 'processing' });
  }

  async markSaved(eventId: string): Promise<void> {
    await db.orm.events.where({ id: eventId }).update({ status: 'saved' });
  }
}