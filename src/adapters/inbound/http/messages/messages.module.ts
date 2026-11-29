import { Module } from '@nestjs/common';
import {
  EVENT_PERSISTENCE,
  UTC_CLOCK,
} from '../../../../application/ports/outbound/persistence.tokens.js';
import type { EventPersistencePort } from '../../../../application/ports/outbound/event-persistence.port.js';
import type { UtcClockPort } from '../../../../application/ports/outbound/utc-clock.port.js';
import { AcceptMessageUseCase } from '../../../../application/use-cases/accept-message.use-case.js';
import { SystemUtcClockAdapter } from '../../../outbound/clock/system-utc-clock.adapter.js';
import { PrismaPersistenceModule } from '../../../outbound/persistence/prisma/prisma-persistence.module.js';
import { MessagesController } from './messages.controller.js';

@Module({
  imports: [PrismaPersistenceModule],
  controllers: [MessagesController],
  providers: [
    SystemUtcClockAdapter,
    {
      provide: UTC_CLOCK,
      useExisting: SystemUtcClockAdapter,
    },
    {
      provide: AcceptMessageUseCase,
      useFactory: (events: EventPersistencePort, clock: UtcClockPort) =>
        new AcceptMessageUseCase(events, clock),
      inject: [EVENT_PERSISTENCE, UTC_CLOCK],
    },
  ],
})
export class MessagesModule {}