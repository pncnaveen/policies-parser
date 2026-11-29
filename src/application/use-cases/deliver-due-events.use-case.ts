import type { EventPersistencePort } from '../ports/outbound/event-persistence.port.js';
import type { MessagePersistencePort } from '../ports/outbound/message-persistence.port.js';
import type { UtcClockPort } from '../ports/outbound/utc-clock.port.js';

export class DeliverDueEventsUseCase {
  constructor(
    private readonly events: EventPersistencePort,
    private readonly messages: MessagePersistencePort,
    private readonly clock: UtcClockPort,
  ) {}

  async execute(): Promise<void> {
    const now = this.clock.now();
    const due = await this.events.findDueForDelivery(now);
    if (due.length === 0) {
      return;
    }
    const eventIds = due.map((event) => event.id);
    await this.events.markProcessingByIds(eventIds);
    const insertedAt = this.clock.now();
    for (const event of due) {
      const alreadyDelivered = await this.messages.existsByEventId(event.id);
      if (!alreadyDelivered) {
        await this.messages.insertDelivered(
          event.id,
          event.message,
          insertedAt,
        );
      }
      await this.events.markSaved(event.id);
    }
  }
}