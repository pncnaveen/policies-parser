import type { Response } from 'express';

export type MessagesApiBody = { message: string; status: number };

export const MESSAGES_SUCCESS =
  'Message received and will be stored on the mentioned date and time';
export const MESSAGES_PAST = 'mentioned date and time is already past';
export const MESSAGES_INVALID = 'Invalid date and time';
export const MESSAGES_INTERNAL_ERROR = 'Internal server error';

export const sendMessagesApiResponse = (
  res: Response,
  status: number,
  message: string,
): void => {
  res.status(status).json({ message, status } satisfies MessagesApiBody);
};