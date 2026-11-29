import { parseCalendarDate } from '../policy-file/parse-dates.js';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TIME_MINUTE_ONLY = /^\d{2}:\d{2}$/;

export type MessageScheduleFields = {
  message?: unknown;
  date?: unknown;
  time?: unknown;
};

export type ParsedMessageSchedule = {
  message: string;
  scheduleAt: Date;
};

export const parseMessageSchedule = (
  fields: MessageScheduleFields,
): ParsedMessageSchedule | null => {
  if (typeof fields.message !== 'string') {
    return null;
  }
  const message = fields.message.trim();
  if (!message) {
    return null;
  }
  if (typeof fields.date !== 'string' || typeof fields.time !== 'string') {
    return null;
  }
  const date = fields.date.trim();
  const time = fields.time.trim();
  if (!DATE_ONLY.test(date) || !TIME_MINUTE_ONLY.test(time)) {
    return null;
  }
  const calendar = parseCalendarDate(date);
  if (!calendar) {
    return null;
  }
  const [hourPart, minutePart] = time.split(':');
  const hour = Number(hourPart);
  const minute = Number(minutePart);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  const scheduleAt = new Date(
    Date.UTC(
      calendar.getUTCFullYear(),
      calendar.getUTCMonth(),
      calendar.getUTCDate(),
      hour,
      minute,
      0,
      0,
    ),
  );
  if (
    scheduleAt.getUTCFullYear() !== calendar.getUTCFullYear() ||
    scheduleAt.getUTCMonth() !== calendar.getUTCMonth() ||
    scheduleAt.getUTCDate() !== calendar.getUTCDate()
  ) {
    return null;
  }
  return { message, scheduleAt };
};