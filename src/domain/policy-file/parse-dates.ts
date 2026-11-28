const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const toUtcCalendarDate = (year: number, month: number, day: number): Date | null => {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
};

/** Parse policy date strings already normalized to `YYYY-MM-DD`. */
export const parseCalendarDate = (raw: string): Date | null => {
  const trimmed = raw.trim();
  if (!trimmed || !DATE_ONLY.test(trimmed)) {
    return null;
  }
  const [y, m, d] = trimmed.split('-').map(Number);
  return toUtcCalendarDate(y!, m!, d!);
};