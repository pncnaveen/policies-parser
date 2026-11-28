export type EventStatus = 'pending' | 'processing' | 'saved';

export type ScheduledEvent = {
  id: string;
  message: string;
  scheduleAt: Date;
  status: EventStatus;
};