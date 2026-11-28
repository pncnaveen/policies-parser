import { Module } from '@nestjs/common';
import {
  DIMENSION_PERSISTENCE,
  EVENT_PERSISTENCE,
  MESSAGE_PERSISTENCE,
  PERSISTENCE_CONNECTION,
  POLICY_PERSISTENCE,
  USER_PERSISTENCE,
} from '../../../../application/ports/outbound/persistence.tokens.js';
import { PrismaConnectionService } from './prisma-connection.service.js';
import { PrismaDimensionRepository } from './repositories/dimension.repository.js';
import { PrismaEventRepository } from './repositories/event.repository.js';
import { PrismaMessageRepository } from './repositories/message.repository.js';
import { PrismaPolicyRepository } from './repositories/policy.repository.js';
import { PrismaUserRepository } from './repositories/user.repository.js';

@Module({
  providers: [
    PrismaConnectionService,
    PrismaPolicyRepository,
    PrismaUserRepository,
    PrismaEventRepository,
    PrismaMessageRepository,
    PrismaDimensionRepository,
    {
      provide: PERSISTENCE_CONNECTION,
      useExisting: PrismaConnectionService,
    },
    {
      provide: POLICY_PERSISTENCE,
      useExisting: PrismaPolicyRepository,
    },
    {
      provide: USER_PERSISTENCE,
      useExisting: PrismaUserRepository,
    },
    {
      provide: EVENT_PERSISTENCE,
      useExisting: PrismaEventRepository,
    },
    {
      provide: MESSAGE_PERSISTENCE,
      useExisting: PrismaMessageRepository,
    },
    {
      provide: DIMENSION_PERSISTENCE,
      useExisting: PrismaDimensionRepository,
    },
  ],
  exports: [
    PERSISTENCE_CONNECTION,
    POLICY_PERSISTENCE,
    USER_PERSISTENCE,
    EVENT_PERSISTENCE,
    MESSAGE_PERSISTENCE,
    DIMENSION_PERSISTENCE,
  ],
})
export class PrismaPersistenceModule {}