import type { ApiResponseOptions } from '@nestjs/swagger';

const policiesErrorJson = (
  status: 400 | 404 | 500,
  description: string,
  examples: Record<string, string>,
): ApiResponseOptions => ({
  status,
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['error', 'status'],
        properties: {
          error: { type: 'string' },
          status: { type: 'integer', enum: [status] },
        },
      },
      examples: Object.fromEntries(
        Object.entries(examples).map(([name, error]) => [
          name,
          { value: { error, status } },
        ]),
      ),
    },
  },
});

export const policiesUpload400 = (): ApiResponseOptions =>
  policiesErrorJson(400, 'Upload validation failed', {
    invalidFileType: 'invalid file type',
    missingRequiredColumn: 'missing required column',
    invalidDateValue: 'invalid date value',
  });

export const policiesUpload500 = (): ApiResponseOptions =>
  policiesErrorJson(500, 'Unhandled server fault', {
    internal: 'Internal server error',
  });

export const policiesSearch400 = (): ApiResponseOptions =>
  policiesErrorJson(400, 'Missing username query', {
    usernameRequired: 'username is required',
  });

export const policiesSearch404 = (): ApiResponseOptions =>
  policiesErrorJson(404, 'Unknown username', {
    userNotFound: 'user not found',
  });

export const policiesSearch500 = (): ApiResponseOptions =>
  policiesUpload500();

export const policiesAggregate400 = (): ApiResponseOptions =>
  policiesErrorJson(400, 'Invalid pagination query', {
    invalidPage: 'page must be a positive integer',
    invalidLimit: 'limit must be an integer from 1 to 200',
  });

export const policiesAggregate500 = (): ApiResponseOptions =>
  policiesUpload500();

const messagesJson = (
  status: 201 | 400 | 500,
  description: string,
  examples: Record<string, string>,
): ApiResponseOptions => ({
  status,
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['message', 'status'],
        properties: {
          message: { type: 'string' },
          status: { type: 'integer', enum: [status] },
        },
      },
      examples: Object.fromEntries(
        Object.entries(examples).map(([name, message]) => [
          name,
          { value: { message, status } },
        ]),
      ),
    },
  },
});

export const messagePost201 = (): ApiResponseOptions =>
  messagesJson(201, 'Schedule accepted', {
    accepted:
      'Message received and will be stored on the mentioned date and time',
  });

export const messagePost400 = (): ApiResponseOptions =>
  messagesJson(400, 'Invalid or past schedule', {
    past: 'mentioned date and time is already past',
    invalid: 'Invalid date and time',
  });

export const messagePost500 = (): ApiResponseOptions =>
  messagesJson(500, 'Unhandled server fault', {
    internal: 'Internal server error',
  });