import type { User } from '../../../domain/entities/user.js';

export interface UserPersistencePort {
  readonly ready: true;
  count(): Promise<number>;
  findAll(): Promise<User[]>;
}