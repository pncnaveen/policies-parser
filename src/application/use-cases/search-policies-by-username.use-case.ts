import type { PolicyPersistencePort } from '../ports/outbound/policy-persistence.port.js';
import type { UserPersistencePort } from '../ports/outbound/user-persistence.port.js';
import { mapPolicyReadRowsForApi } from '../policy-read/map-policies-for-api.js';
import type { PolicyResponseItem } from '../read-models/policy-response.js';

export type SearchPoliciesByUsernameResult =
  | { readonly status: 'user_not_found' }
  | { readonly status: 'ok'; readonly policies: PolicyResponseItem[] };

export class SearchPoliciesByUsernameUseCase {
  constructor(
    private readonly users: UserPersistencePort,
    private readonly policies: PolicyPersistencePort,
  ) {}

  async execute(username: string): Promise<SearchPoliciesByUsernameResult> {
    const user = await this.users.findByFirstname(username);
    if (!user) {
      return { status: 'user_not_found' };
    }
    const userPolicies = await this.policies.findByUserIdWithDimensionNames(
      user.id,
    );
    return {
      status: 'ok',
      policies: mapPolicyReadRowsForApi(userPolicies, user.firstname),
    };
  }
}