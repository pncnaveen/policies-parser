export const floorToUtcMinuteMs = (value: Date): number =>
  Date.UTC(
    value.getUTCFullYear(),
    value.getUTCMonth(),
    value.getUTCDate(),
    value.getUTCHours(),
    value.getUTCMinutes(),
  );

export const isUtcMinuteBefore = (schedule: Date, now: Date): boolean =>
  floorToUtcMinuteMs(schedule) < floorToUtcMinuteMs(now);

export const isUtcMinuteAtOrBeforeNow = (schedule: Date, now: Date): boolean =>
  floorToUtcMinuteMs(schedule) <= floorToUtcMinuteMs(now);