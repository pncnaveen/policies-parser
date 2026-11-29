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

export type ParsedScheduleTime = {
  hour: number;
  minute: number;
};

export const parseMessage = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const message = value.trim();
  return message ? message : null;
};

export const parseDate = (value: unknown): Date | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const date = value.trim();
  if (!DATE_ONLY.test(date)) {
    return null;
  }
  return parseCalendarDate(date);
};

export const parseTime = (value: unknown): ParsedScheduleTime | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const time = value.trim();
  if (!TIME_MINUTE_ONLY.test(time)) {
    return null;
  }
  const [hourPart, minutePart] = time.split(':');
  const hour = Number(hourPart);
  const minute = Number(minutePart);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return { hour, minute };
};

export const parseMessageSchedule = (
  fields: MessageScheduleFields,
): ParsedMessageSchedule | null => {
  const message = parseMessage(fields.message);
  if (!message) {
    return null;
  }
  const calendar = parseDate(fields.date);
  if (!calendar) {
    return null;
  }
  const time = parseTime(fields.time);
  if (!time) {
    return null;
  }
  const scheduleAt = new Date(
    Date.UTC(
      calendar.getUTCFullYear(),
      calendar.getUTCMonth(),
      calendar.getUTCDate(),
      time.hour,
      time.minute,
      0,
      0,
    ),
  );
  return { message, scheduleAt };
};