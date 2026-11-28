import { Injectable } from '@nestjs/common';
import type { DimensionPersistencePort } from '../../../../../application/ports/outbound/dimension-persistence.port.js';
import type {
  Account,
  Agent,
  PolicyCarrier,
  PolicyCategory,
} from '../../../../../domain/entities/dimensions.js';
import { db } from '../../../../../prisma/db.js';
import {
  mapAccount,
  mapAgent,
  mapCarrier,
  mapCategory,
} from '../mappers.js';

@Injectable()
export class PrismaDimensionRepository implements DimensionPersistencePort {
  readonly ready = true as const;

  async countAgents(): Promise<number> {
    return (await db.orm.agents.all()).length;
  }

  async findAgents(): Promise<Agent[]> {
    return (await db.orm.agents.all()).map(mapAgent);
  }

  async countAccounts(): Promise<number> {
    return (await db.orm.accounts.all()).length;
  }

  async findAccounts(): Promise<Account[]> {
    return (await db.orm.accounts.all()).map(mapAccount);
  }

  async countCategories(): Promise<number> {
    return (await db.orm.policy_categories.all()).length;
  }

  async findCategories(): Promise<PolicyCategory[]> {
    return (await db.orm.policy_categories.all()).map(mapCategory);
  }

  async countCarriers(): Promise<number> {
    return (await db.orm.policy_carriers.all()).length;
  }

  async findCarriers(): Promise<PolicyCarrier[]> {
    return (await db.orm.policy_carriers.all()).map(mapCarrier);
  }
}