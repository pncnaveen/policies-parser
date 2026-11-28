import { Injectable } from '@nestjs/common';
import type { PolicyPersistencePort } from '../../../../../application/ports/outbound/policy-persistence.port.js';
import type { Policy } from '../../../../../domain/entities/policy.js';
import { db } from '../../../../../prisma/db.js';
import { mapPolicy } from '../mappers.js';

@Injectable()
export class PrismaPolicyRepository implements PolicyPersistencePort {
  readonly ready = true as const;

  async count(): Promise<number> {
    return (await db.orm.policies.all()).length;
  }

  async findAll(): Promise<Policy[]> {
    const rows = await db.orm.policies.all();
    return rows.map(mapPolicy);
  }
}