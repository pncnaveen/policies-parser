import type { PolicyFileRow, UploadOutcome } from './canonical-columns.js';
import { parseCalendarDate } from './parse-dates.js';

const isSkippable = (row: PolicyFileRow): boolean =>
  !row.policy_number.trim() || !row.firstname.trim();

export const validatePolicyRows = (rows: PolicyFileRow[]): UploadOutcome | null => {
  for (const row of rows) {
    if (isSkippable(row)) {
      continue;
    }
    const dob = parseCalendarDate(row.dob);
    const start = parseCalendarDate(row.policy_start_date);
    const end = parseCalendarDate(row.policy_end_date);
    if (!dob || !start || !end) {
      return { ok: false, error: 'invalid date value' };
    }
  }
  return null;
};

export const countInsertableRows = (rows: PolicyFileRow[]): number =>
  rows.filter((row) => !isSkippable(row)).length;

export const isRowSkippable = isSkippable;