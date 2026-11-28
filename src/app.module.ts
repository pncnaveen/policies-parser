import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './adapters/inbound/http/health.controller.js';
import { PrismaPersistenceModule } from './adapters/outbound/persistence/prisma/prisma-persistence.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    PrismaPersistenceModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}