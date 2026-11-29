import type { DeliveredMessage } from '../../../../domain/entities/message.js';
import type { ScheduledEvent } from '../../../../domain/entities/event.js';
import type { PolicyWithDimensionNames } from '../../../../application/read-models/policy-with-dimension-names.js';
import type {
  UserAggregateBundleRead,
  UserForAggregateRead,
} from '../../../../application/read-models/user-for-aggregate-read.js';
import type { Policy } from '../../../../domain/entities/policy.js';
import type { User } from '../../../../domain/entities/user.js';
import type {
  Account,
  Agent,
  PolicyCarrier,
  PolicyCategory,
} from '../../../../domain/entities/dimensions.js';

const toId = (value: { toString(): string } | string): string =>
  typeof value === 'string' ? value : value.toString();

const toDateOnly = (value: Date): string => value.toISOString().slice(0, 10);

export const mapAgent = (row: { id: unknown; name: string }): Agent => ({
  id: toId(row.id as { toString(): string }),
  name: row.name,
});

export const mapAccount = (row: { id: unknown; name: string }): Account => ({
  id: toId(row.id as { toString(): string }),
  name: row.name,
});

export const mapCategory = (row: {
  id: unknown;
  name: string;
}): PolicyCategory => ({
  id: toId(row.id as { toString(): string }),
  name: row.name,
});

export const mapCarrier = (row: {
  id: unknown;
  name: string;
}): PolicyCarrier => ({
  id: toId(row.id as { toString(): string }),
  name: row.name,
});

export const mapUser = (row: {
  id: unknown;
  firstname: string;
  dob: Date;
  address: string | null;
  phoneNumber: string | null;
  state: string | null;
  zipCode: string | null;
  email: string | null;
  gender: string | null;
  userType: string | null;
  agentId: unknown;
  accountId: unknown;
}): User => ({
  id: toId(row.id as { toString(): string }),
  firstname: row.firstname,
  dob: toDateOnly(row.dob),
  address: row.address,
  phoneNumber: row.phoneNumber,
  state: row.state,
  zipCode: row.zipCode,
  email: row.email,
  gender: row.gender,
  userType: row.userType,
  agentId: toId(row.agentId as { toString(): string }),
  accountId: toId(row.accountId as { toString(): string }),
});

export const mapPolicy = (row: {
  id: unknown;
  policyNumber: string;
  policyStartDate: Date;
  policyEndDate: Date;
  userId: unknown;
  policyCategoryId: unknown;
  policyCarrierId: unknown;
}): Policy => ({
  id: toId(row.id as { toString(): string }),
  policyNumber: row.policyNumber,
  policyStartDate: toDateOnly(row.policyStartDate),
  policyEndDate: toDateOnly(row.policyEndDate),
  userId: toId(row.userId as { toString(): string }),
  policyCategoryId: toId(row.policyCategoryId as { toString(): string }),
  policyCarrierId: toId(row.policyCarrierId as { toString(): string }),
});

const mapPolicyDimensionNamesFromRow = (row: {
  policyNumber: string;
  policyStartDate: Date;
  policyEndDate: Date;
  policyCategory?: { name: string } | null;
  policyCarrier?: { name: string } | null;
}): PolicyWithDimensionNames => ({
  policyNumber: row.policyNumber,
  policyStartDate: toDateOnly(row.policyStartDate),
  policyEndDate: toDateOnly(row.policyEndDate),
  categoryName: row.policyCategory?.name ?? '',
  companyName: row.policyCarrier?.name ?? '',
});

export const mapPolicyWithDimensionNames = mapPolicyDimensionNamesFromRow;

const mapAggregatePolicyFromRaw = (row: {
  policyNumber: string;
  policyStartDate: Date | string;
  policyEndDate: Date | string;
  categoryName?: string | null;
  companyName?: string | null;
}): PolicyWithDimensionNames => ({
  policyNumber: row.policyNumber,
  policyStartDate:
    row.policyStartDate instanceof Date
      ? toDateOnly(row.policyStartDate)
      : String(row.policyStartDate).slice(0, 10),
  policyEndDate:
    row.policyEndDate instanceof Date
      ? toDateOnly(row.policyEndDate)
      : String(row.policyEndDate).slice(0, 10),
  categoryName: row.categoryName ?? '',
  companyName: row.companyName ?? '',
});

export const mapUserAggregateBundleFromRaw = (row: {
  _id: unknown;
  firstname: string;
  dob: Date | string;
  address: string | null;
  phoneNumber: string | null;
  state: string | null;
  zipCode: string | null;
  email: string | null;
  gender: string | null;
  userType: string | null;
  agentName?: string | null;
  accountName?: string | null;
  policies?: Array<{
    policyNumber: string;
    policyStartDate: Date | string;
    policyEndDate: Date | string;
    categoryName?: string | null;
    companyName?: string | null;
  }>;
}): UserAggregateBundleRead => ({
  id: toId(row._id as { toString(): string }),
  firstname: row.firstname,
  dob:
    row.dob instanceof Date
      ? toDateOnly(row.dob)
      : String(row.dob).slice(0, 10),
  address: row.address,
  phoneNumber: row.phoneNumber,
  state: row.state,
  zipCode: row.zipCode,
  email: row.email,
  gender: row.gender,
  userType: row.userType,
  agentName: row.agentName ?? '',
  accountName: row.accountName ?? '',
  policies: (row.policies ?? []).map(mapAggregatePolicyFromRaw),
});

export const mapUserForAggregateRead = (row: {
  id: unknown;
  firstname: string;
  dob: Date;
  address: string | null;
  phoneNumber: string | null;
  state: string | null;
  zipCode: string | null;
  email: string | null;
  gender: string | null;
  userType: string | null;
  agent?: { name: string } | null;
  account?: { name: string } | null;
}): UserForAggregateRead => ({
  id: toId(row.id as { toString(): string }),
  firstname: row.firstname,
  dob: toDateOnly(row.dob),
  address: row.address,
  phoneNumber: row.phoneNumber,
  state: row.state,
  zipCode: row.zipCode,
  email: row.email,
  gender: row.gender,
  userType: row.userType,
  agentName: row.agent?.name ?? '',
  accountName: row.account?.name ?? '',
});

export const mapEvent = (row: {
  id: unknown;
  message: string;
  scheduleAt: Date;
  status: 'pending' | 'processing' | 'saved';
}): ScheduledEvent => ({
  id: toId(row.id as { toString(): string }),
  message: row.message,
  scheduleAt: row.scheduleAt,
  status: row.status,
});

export const mapMessage = (row: {
  id: unknown;
  eventId: string;
  message: string;
  insertedAt: Date;
}): DeliveredMessage => ({
  id: toId(row.id as { toString(): string }),
  eventId: row.eventId,
  message: row.message,
  insertedAt: row.insertedAt,
});