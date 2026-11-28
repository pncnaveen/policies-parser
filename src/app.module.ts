import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './adapters/inbound/http/health/health.module.js';
import { PoliciesUploadModule } from './adapters/inbound/http/policies/policies-upload.module.js';
import { PrismaPersistenceModule } from './adapters/outbound/persistence/prisma/prisma-persistence.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    PrismaPersistenceModule,
    HealthModule,
    PoliciesUploadModule,
  ],
})
export class AppModule {}