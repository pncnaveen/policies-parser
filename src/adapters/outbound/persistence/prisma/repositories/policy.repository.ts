import { Injectable } from '@nestjs/common';
import type { PolicyPersistencePort } from '../../../../../application/ports/outbound/policy-persistence.port.js';
import type { PolicyWithDimensionNames } from '../../../../../application/read-models/policy-with-dimension-names.js';
import type { Policy } from '../../../../../domain/entities/policy.js';
import { db } from '../../../../../prisma/db.js';
import { mapPolicy, mapPolicyWithDimensionNames } from '../mappers.js';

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

  async findByUserId(userId: string): Promise<Policy[]> {
    const rows = await db.orm.policies.where({ userId }).all();
    return rows.map(mapPolicy);
  }

  async findByUserIdWithDimensionNames(
    userId: string,
  ): Promise<PolicyWithDimensionNames[]> {
    const rows = await db.orm.policies
      .where({ userId })
      .include('policyCategory')
      .include('policyCarrier')
      .all();
    return rows.map(mapPolicyWithDimensionNames);
  }
}