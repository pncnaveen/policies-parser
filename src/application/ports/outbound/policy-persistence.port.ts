import type { Policy } from '../../../domain/entities/policy.js';

/** Outbound port for Policy documents (implemented in later stories). */
export interface PolicyPersistencePort {
  readonly ready: true;
  count(): Promise<number>;
  findAll(): Promise<Policy[]>;
}