import type { UserPersistencePort } from '../ports/outbound/user-persistence.port.js';
import { mapUserAggregateFromReadRows } from '../policy-read/map-policies-for-api.js';
import type {
  AggregateUsersPageQuery,
  UserAggregatePageResponse,
} from '../read-models/aggregate-page.js';

export class AggregateUsersWithPoliciesUseCase {
  constructor(private readonly users: UserPersistencePort) {}

  async execute(
    query: AggregateUsersPageQuery,
  ): Promise<UserAggregatePageResponse> {
    const page = await this.users.findAllForAggregate(query);
    return {
      items: page.items.map((user) =>
        mapUserAggregateFromReadRows(user, user.policies),
      ),
      page: page.page,
      limit: page.limit,
      total: page.total,
    };
  }
}