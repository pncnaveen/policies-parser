import { Module } from '@nestjs/common';
import {
  EVENT_PERSISTENCE,
  MESSAGE_PERSISTENCE,
  UTC_CLOCK,
} from '../../../application/ports/outbound/persistence.tokens.js';
import type { EventPersistencePort } from '../../../application/ports/outbound/event-persistence.port.js';
import type { MessagePersistencePort } from '../../../application/ports/outbound/message-persistence.port.js';
import type { UtcClockPort } from '../../../application/ports/outbound/utc-clock.port.js';
import { DeliverDueEventsUseCase } from '../../../application/use-cases/deliver-due-events.use-case.js';
import { SystemUtcClockAdapter } from '../clock/system-utc-clock.adapter.js';
import { PrismaPersistenceModule } from '../persistence/prisma/prisma-persistence.module.js';
import { EventDeliveryWorkerAdapter } from './event-delivery-worker.adapter.js';

@Module({
  imports: [PrismaPersistenceModule],
  providers: [
    SystemUtcClockAdapter,
    {
      provide: UTC_CLOCK,
      useExisting: SystemUtcClockAdapter,
    },
    {
      provide: DeliverDueEventsUseCase,
      useFactory: (
        events: EventPersistencePort,
        messages: MessagePersistencePort,
        clock: UtcClockPort,
      ) => new DeliverDueEventsUseCase(events, messages, clock),
      inject: [EVENT_PERSISTENCE, MESSAGE_PERSISTENCE, UTC_CLOCK],
    },
    EventDeliveryWorkerAdapter,
  ],
})
export class SchedulerModule {}