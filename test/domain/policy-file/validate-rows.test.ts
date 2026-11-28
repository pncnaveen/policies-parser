import assert from 'node:assert/strict';
import test from 'node:test';
import type { PolicyFileRow } from '../../../src/domain/policy-file/canonical-columns.js';
import { validatePolicyRows } from '../../../src/domain/policy-file/validate-rows.js';

const baseRow = (): PolicyFileRow => ({
  firstname: 'Ada',
  userType: '',
  dob: '1990-01-01',
  address: '',
  phone: '',
  state: '',
  zip: '',
  email: '',
  gender: '',
  agent: 'A1',
  account_name: 'Ac1',
  category_name: 'C1',
  company_name: 'Co1',
  policy_number: 'P1',
  policy_start_date: '2020-01-01',
  policy_end_date: '2021-01-01',
});

test('skips rows missing policy number or firstname without date failure', () => {
  const row = baseRow();
  row.policy_number = '';
  assert.equal(validatePolicyRows([row]), null);
});

test('fails file on bad required date for non-skipped row', () => {
  const row = baseRow();
  row.dob = 'not-a-date';
  assert.deepEqual(validatePolicyRows([row]), {
    ok: false,
    error: 'invalid date value',
  });
});