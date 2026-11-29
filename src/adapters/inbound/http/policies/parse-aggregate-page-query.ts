import {
  DEFAULT_AGGREGATE_PAGE_LIMIT,
  MAX_AGGREGATE_PAGE_LIMIT,
} from '../../../../application/read-models/aggregate-page.js';

export type ParsedAggregatePageQuery =
  | { ok: true; page: number; limit: number }
  | { ok: false; error: string };

export const parseAggregatePageQuery = (
  pageRaw: string | undefined,
  limitRaw: string | undefined,
): ParsedAggregatePageQuery => {
  const page = pageRaw === undefined ? 1 : Number(pageRaw);
  const limit =
    limitRaw === undefined ? DEFAULT_AGGREGATE_PAGE_LIMIT : Number(limitRaw);

  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: 'page must be a positive integer' };
  }
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > MAX_AGGREGATE_PAGE_LIMIT
  ) {
    return {
      ok: false,
      error: `limit must be an integer from 1 to ${MAX_AGGREGATE_PAGE_LIMIT}`,
    };
  }
  return { ok: true, page, limit };
};