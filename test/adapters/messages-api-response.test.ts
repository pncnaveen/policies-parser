import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MESSAGES_INVALID,
  MESSAGES_INTERNAL_ERROR,
  MESSAGES_PAST,
  MESSAGES_SUCCESS,
} from '../../src/adapters/inbound/http/messages/messages-api-response.js';

test('message API uses exact PRD strings', () => {
  assert.equal(
    MESSAGES_SUCCESS,
    'Message received and will be stored on the mentioned date and time',
  );
  assert.equal(MESSAGES_PAST, 'mentioned date and time is already past');
  assert.equal(MESSAGES_INVALID, 'Invalid date and time');
  assert.equal(MESSAGES_INTERNAL_ERROR, 'Internal server error');
});