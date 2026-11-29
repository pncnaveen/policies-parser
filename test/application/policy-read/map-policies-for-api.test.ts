import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  aggregateGenderForApi,
  mapPoliciesForApi,
  mapPolicyReadRowsForApi,
  mapUserAggregateForApi,
  mapUserAggregateFromReadRows,
} from '../../../src/application/policy-read/map-policies-for-api.js';

describe('map-policies-for-api', () => {
  it('mapPolicyReadRowsForApi attaches username to persisted read rows', () => {
    const items = mapPolicyReadRowsForApi(
      [
        {
          policyNumber: 'PN-2',
          policyStartDate: '2020-02-02',
          policyEndDate: '2021-02-02',
          categoryName: 'Home',
          companyName: 'Beta Ins',
        },
      ],
      'Bob',
    );
    assert.deepEqual(items[0], {
      policyNumber: 'PN-2',
      policyStartDate: '2020-02-02',
      policyEndDate: '2021-02-02',
      categoryName: 'Home',
      companyName: 'Beta Ins',
      username: 'Bob',
    });
  });

  it('maps policy rows with dimension names and username', () => {
    const items = mapPoliciesForApi(
      [
        {
          id: 'p1',
          policyNumber: 'PN-1',
          policyStartDate: '2020-01-01',
          policyEndDate: '2021-01-01',
          userId: 'u1',
          policyCategoryId: 'c1',
          policyCarrierId: 'co1',
        },
      ],
      'Alice',
      {
        categories: new Map([['c1', 'Auto']]),
        carriers: new Map([['co1', 'Acme Ins']]),
      },
    );
    assert.equal(items.length, 1);
    assert.deepEqual(items[0], {
      policyNumber: 'PN-1',
      policyStartDate: '2020-01-01',
      policyEndDate: '2021-01-01',
      categoryName: 'Auto',
      companyName: 'Acme Ins',
      username: 'Alice',
    });
  });

  it('aggregateGenderForApi turns blank gender into null', () => {
    assert.equal(aggregateGenderForApi(''), null);
    assert.equal(aggregateGenderForApi('  '), null);
    assert.equal(aggregateGenderForApi(null), null);
    assert.equal(aggregateGenderForApi('F'), 'F');
  });

  it('mapUserAggregateFromReadRows uses embedded dimension names', () => {
    const aggregate = mapUserAggregateFromReadRows(
      {
        id: 'u1',
        firstname: 'Alice',
        dob: '1980-05-05',
        address: null,
        phoneNumber: null,
        state: null,
        zipCode: null,
        email: null,
        gender: '',
        userType: null,
        agentName: 'Agent X',
        accountName: 'Account Y',
      },
      [
        {
          policyNumber: 'PN-1',
          policyStartDate: '2020-01-01',
          policyEndDate: '2021-01-01',
          categoryName: 'Auto',
          companyName: 'Acme Ins',
        },
      ],
    );
    assert.equal(aggregate.count, 1);
    assert.equal(aggregate.policies[0]?.categoryName, 'Auto');
    assert.equal(aggregate.gender, null);
    assert.equal(aggregate.agentName, 'Agent X');
  });

  it('mapUserAggregateForApi sets count from policies length', () => {
    const user = {
      id: 'u1',
      firstname: 'Alice',
      dob: '1980-05-05',
      address: null,
      phoneNumber: null,
      state: null,
      zipCode: null,
      email: null,
      gender: '',
      userType: null,
      agentId: 'a1',
      accountId: 'ac1',
    };
    const aggregate = mapUserAggregateForApi(user, [], {
      agents: new Map([['a1', 'Agent X']]),
      accounts: new Map([['ac1', 'Account Y']]),
      categories: new Map(),
      carriers: new Map(),
    });
    assert.equal(aggregate.count, 0);
    assert.equal(aggregate.policies.length, 0);
    assert.equal(aggregate.gender, null);
    assert.equal(aggregate.username, 'Alice');
    assert.equal(aggregate.agentName, 'Agent X');
    assert.equal(aggregate.accountName, 'Account Y');
  });
});