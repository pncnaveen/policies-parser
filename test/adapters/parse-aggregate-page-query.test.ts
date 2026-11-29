import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseAggregatePageQuery } from '../../src/adapters/inbound/http/policies/parse-aggregate-page-query.js';

describe('parse-aggregate-page-query', () => {
  it('defaults page 1 and limit 50', () => {
    const parsed = parseAggregatePageQuery(undefined, undefined);
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.page, 1);
      assert.equal(parsed.limit, 50);
    }
  });

  it('rejects invalid page', () => {
    const parsed = parseAggregatePageQuery('0', '10');
    assert.equal(parsed.ok, false);
  });

  it('rejects limit above max', () => {
    const parsed = parseAggregatePageQuery('1', '201');
    assert.equal(parsed.ok, false);
  });
});