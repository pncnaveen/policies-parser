import type { PolicyWithDimensionNames } from './policy-with-dimension-names.js';

/** User fields for CAP-3 aggregate with agent/account names resolved at the adapter. */
export type UserForAggregateRead = {
  id: string;
  firstname: string;
  dob: string;
  address: string | null;
  phoneNumber: string | null;
  state: string | null;
  zipCode: string | null;
  email: string | null;
  gender: string | null;
  userType: string | null;
  agentName: string;
  accountName: string;
};

/** User + nested policies from a single aggregation read (CAP-3). */
export type UserAggregateBundleRead = UserForAggregateRead & {
  policies: PolicyWithDimensionNames[];
};

export type UserAggregateBundlePage = {
  items: UserAggregateBundleRead[];
  page: number;
  limit: number;
  total: number;
};