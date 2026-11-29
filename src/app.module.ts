import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './adapters/inbound/http/health/health.module.js';
import { MessagesModule } from './adapters/inbound/http/messages/messages.module.js';
import { PoliciesModule } from './adapters/inbound/http/policies/policies.module.js';
import { PrismaPersistenceModule } from './adapters/outbound/persistence/prisma/prisma-persistence.module.js';
import { MonitorModule } from './adapters/outbound/monitor/monitor.module.js';
import { SchedulerModule } from './adapters/outbound/scheduler/scheduler.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    PrismaPersistenceModule,
    HealthModule,
    PoliciesModule,
    MessagesModule,
    SchedulerModule,
    MonitorModule,
  ],
})
export class AppModule {}