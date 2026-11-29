import type { Response } from 'express';

export type PoliciesApiErrorBody = { error: string; status: number };

export const sendPoliciesApiError = (
  res: Response,
  status: number,
  error: string,
): void => {
  res.status(status).json({ error, status } satisfies PoliciesApiErrorBody);
};