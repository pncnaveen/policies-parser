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
}