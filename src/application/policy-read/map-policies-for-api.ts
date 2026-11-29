import type { Policy } from '../../domain/entities/policy.js';
import type { User } from '../../domain/entities/user.js';
import type { PolicyWithDimensionNames } from '../read-models/policy-with-dimension-names.js';
import type { UserForAggregateRead } from '../read-models/user-for-aggregate-read.js';
import type {
  PolicyResponseItem,
  UserAggregateItem,
} from '../read-models/policy-response.js';

export type DimensionNameMaps = {
  categories: Map<string, string>;
  carriers: Map<string, string>;
  agents: Map<string, string>;
  accounts: Map<string, string>;
};

export const aggregateGenderForApi = (
  gender: string | null | undefined,
): string | null => {
  if (gender == null) {
    return null;
  }
  const trimmed = gender.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const mapPolicyRow = (
  policy: Policy,
  username: string,
  maps: Pick<DimensionNameMaps, 'categories' | 'carriers'>,
): PolicyResponseItem => ({
  policyNumber: policy.policyNumber,
  policyStartDate: policy.policyStartDate,
  policyEndDate: policy.policyEndDate,
  categoryName: maps.categories.get(policy.policyCategoryId) ?? '',
  companyName: maps.carriers.get(policy.policyCarrierId) ?? '',
  username,
});

export const mapPoliciesForApi = (
  policies: Policy[],
  username: string,
  maps: Pick<DimensionNameMaps, 'categories' | 'carriers'>,
): PolicyResponseItem[] =>
  policies.map((policy) => mapPolicyRow(policy, username, maps));

export const mapPolicyReadRowsForApi = (
  policies: PolicyWithDimensionNames[],
  username: string,
): PolicyResponseItem[] =>
  policies.map((policy) => ({
    ...policy,
    username,
  }));

export const mapUserAggregateFromReadRows = (
  user: UserForAggregateRead,
  policies: PolicyWithDimensionNames[],
): UserAggregateItem => {
  const policyItems = mapPolicyReadRowsForApi(policies, user.firstname);
  return {
    username: user.firstname,
    dob: user.dob,
    address: user.address,
    phoneNumber: user.phoneNumber,
    state: user.state,
    zipCode: user.zipCode,
    email: user.email,
    gender: aggregateGenderForApi(user.gender),
    userType: user.userType,
    agentName: user.agentName,
    accountName: user.accountName,
    count: policyItems.length,
    policies: policyItems,
  };
};

export const mapUserAggregateForApi = (
  user: User,
  policies: Policy[],
  maps: DimensionNameMaps,
): UserAggregateItem => {
  const policyItems = mapPoliciesForApi(policies, user.firstname, maps);
  return {
    username: user.firstname,
    dob: user.dob,
    address: user.address,
    phoneNumber: user.phoneNumber,
    state: user.state,
    zipCode: user.zipCode,
    email: user.email,
    gender: aggregateGenderForApi(user.gender),
    userType: user.userType,
    agentName: maps.agents.get(user.agentId) ?? '',
    accountName: maps.accounts.get(user.accountId) ?? '',
    count: policyItems.length,
    policies: policyItems,
  };
};

export const buildDimensionNameMaps = (input: {
  agents: { id: string; name: string }[];
  accounts: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  carriers: { id: string; name: string }[];
}): DimensionNameMaps => ({
  agents: new Map(input.agents.map((row) => [row.id, row.name])),
  accounts: new Map(input.accounts.map((row) => [row.id, row.name])),
  categories: new Map(input.categories.map((row) => [row.id, row.name])),
  carriers: new Map(input.carriers.map((row) => [row.id, row.name])),
});