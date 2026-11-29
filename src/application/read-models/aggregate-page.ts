import type { UserAggregateItem } from './policy-response.js';

export type AggregateUsersPageQuery = {
  page: number;
  limit: number;
};

export type UserAggregatePageResponse = {
  items: UserAggregateItem[];
  page: number;
  limit: number;
  total: number;
};

export const DEFAULT_AGGREGATE_PAGE_LIMIT = 50;
export const MAX_AGGREGATE_PAGE_LIMIT = 200;