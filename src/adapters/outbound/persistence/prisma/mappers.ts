import type { DeliveredMessage } from '../../../../domain/entities/message.js';
import type { ScheduledEvent } from '../../../../domain/entities/event.js';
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