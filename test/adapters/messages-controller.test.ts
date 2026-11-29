import assert from 'node:assert/strict';
import test from 'node:test';
import { MessagesController } from '../../src/adapters/inbound/http/messages/messages.controller.js';
import type { AcceptMessageUseCase } from '../../src/application/use-cases/accept-message.use-case.js';

const mockResponse = () => {
  let statusCode = 0;
  let body: unknown;
  return {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      body = payload;
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
  };
};

test('POST /message returns 500 JSON on unhandled fault', async () => {
  const failing = {
    execute: async () => {
      throw new Error('db down');
    },
  } as unknown as AcceptMessageUseCase;
  const controller = new MessagesController(failing);
  const res = mockResponse();
  await controller.postMessage(
    { message: 'x', date: '2030-01-01', time: '10:00' },
    res as never,
  );
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, {
    message: 'Internal server error',
    status: 500,
  });
});

test('POST /message returns 400 for past schedule', async () => {
  const useCase = {
    execute: async () => ({ outcome: 'past' as const }),
  } as unknown as AcceptMessageUseCase;
  const controller = new MessagesController(useCase);
  const res = mockResponse();
  await controller.postMessage(
    { message: 'x', date: '2030-01-01', time: '10:00' },
    res as never,
  );
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    message: 'mentioned date and time is already past',
    status: 400,
  });
});