import assert from 'node:assert/strict';
import test from 'node:test';
import { spreadsheetDateCellToIso } from '../../src/adapters/outbound/upload-worker/spreadsheet-date-cell.js';

test('spreadsheetDateCellToIso handles US slash display strings', () => {
  assert.equal(spreadsheetDateCellToIso('2/11/60'), '1960-02-11');
  assert.equal(spreadsheetDateCellToIso('11/2/18'), '2018-11-02');
  assert.equal(spreadsheetDateCellToIso('11/2/19'), '2019-11-02');
});

test('spreadsheetDateCellToIso passes through existing ISO', () => {
  assert.equal(spreadsheetDateCellToIso('2019-07-01'), '2019-07-01');
});

test('spreadsheetDateCellToIso handles Date cells', () => {
  const d = new Date(Date.UTC(2018, 10, 2));
  assert.equal(spreadsheetDateCellToIso(d), '2018-11-02');
});