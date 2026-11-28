import { Module } from '@nestjs/common';
import { PrismaPersistenceModule } from '../../../outbound/persistence/prisma/prisma-persistence.module.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [PrismaPersistenceModule],
  controllers: [HealthController],
})
export class HealthModule {}