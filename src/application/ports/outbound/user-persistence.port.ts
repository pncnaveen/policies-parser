import type { User } from '../../../domain/entities/user.js';
import type { AggregateUsersPageQuery } from '../../read-models/aggregate-page.js';
import type { UserAggregateBundlePage } from '../../read-models/user-for-aggregate-read.js';

export interface UserPersistencePort {
  readonly ready: true;
  count(): Promise<number>;
  findAll(): Promise<User[]>;
  findByFirstname(firstname: string): Promise<User | null>;
  findAllForAggregate(
    query: AggregateUsersPageQuery,
  ): Promise<UserAggregateBundlePage>;
}