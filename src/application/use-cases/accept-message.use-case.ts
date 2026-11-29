import { parseMessageSchedule } from '../../domain/scheduling/parse-message-schedule.js';
import type { MessageScheduleFields } from '../../domain/scheduling/parse-message-schedule.js';
import { isUtcMinuteBefore } from '../../domain/scheduling/utc-minute.js';
import type { EventPersistencePort } from '../ports/outbound/event-persistence.port.js';
import type { UtcClockPort } from '../ports/outbound/utc-clock.port.js';

export type AcceptMessageResult =
  | { outcome: 'accepted' }
  | { outcome: 'past' }
  | { outcome: 'invalid' };

export class AcceptMessageUseCase {
  constructor(
    private readonly events: EventPersistencePort,
    private readonly clock: UtcClockPort,
  ) {}

  async execute(fields: MessageScheduleFields): Promise<AcceptMessageResult> {
    const parsed = parseMessageSchedule(fields);
    if (!parsed) {
      return { outcome: 'invalid' };
    }
    const now = this.clock.now();
    if (isUtcMinuteBefore(parsed.scheduleAt, now)) {
      return { outcome: 'past' };
    }
    await this.events.insertPending(parsed.message, parsed.scheduleAt);
    return { outcome: 'accepted' };
  }
}