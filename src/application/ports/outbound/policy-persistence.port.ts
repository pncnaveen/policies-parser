import type { Policy } from '../../../domain/entities/policy.js';
import type { PolicyWithDimensionNames } from '../../read-models/policy-with-dimension-names.js';

/** Outbound port for Policy documents (implemented in later stories). */
export interface PolicyPersistencePort {
  readonly ready: true;
  count(): Promise<number>;
  findAll(): Promise<Policy[]>;
  findByUserId(userId: string): Promise<Policy[]>;
  findByUserIdWithDimensionNames(
    userId: string,
  ): Promise<PolicyWithDimensionNames[]>;
}