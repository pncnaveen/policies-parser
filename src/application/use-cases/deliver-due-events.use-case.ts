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
    for (const event of due) {
      await this.events.markProcessing(event.id);
      const alreadyDelivered = await this.messages.existsByEventId(event.id);
      if (!alreadyDelivered) {
        await this.messages.insertDelivered(
          event.id,
          event.message,
          this.clock.now(),
        );
      }
      await this.events.markSaved(event.id);
    }
  }
}