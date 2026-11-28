import type {
  Account,
  Agent,
  PolicyCarrier,
  PolicyCategory,
} from '../../../domain/entities/dimensions.js';

export interface DimensionPersistencePort {
  readonly ready: true;
  countAgents(): Promise<number>;
  findAgents(): Promise<Agent[]>;
  countAccounts(): Promise<number>;
  findAccounts(): Promise<Account[]>;
  countCategories(): Promise<number>;
  findCategories(): Promise<PolicyCategory[]>;
  countCarriers(): Promise<number>;
  findCarriers(): Promise<PolicyCarrier[]>;
}