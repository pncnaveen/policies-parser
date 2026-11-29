import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  POLICY_PERSISTENCE,
  USER_PERSISTENCE,
} from '../../../../application/ports/outbound/persistence.tokens.js';
import type { PolicyPersistencePort } from '../../../../application/ports/outbound/policy-persistence.port.js';
import type { UserPersistencePort } from '../../../../application/ports/outbound/user-persistence.port.js';
import { UPLOAD_PIPELINE_WORKER } from '../../../../application/ports/outbound/upload.tokens.js';
import { AggregateUsersWithPoliciesUseCase } from '../../../../application/use-cases/aggregate-users-with-policies.use-case.js';
import { SearchPoliciesByUsernameUseCase } from '../../../../application/use-cases/search-policies-by-username.use-case.js';
import { UploadPoliciesUseCase } from '../../../../application/use-cases/upload-policies.use-case.js';
import { UploadPipelineWorkerAdapter } from '../../../outbound/upload-worker/upload-pipeline-worker.adapter.js';
import { PrismaPersistenceModule } from '../../../outbound/persistence/prisma/prisma-persistence.module.js';
import { PoliciesController } from './policies.controller.js';

@Module({
  imports: [PrismaPersistenceModule],
  controllers: [PoliciesController],
  providers: [
    UploadPipelineWorkerAdapter,
    {
      provide: UPLOAD_PIPELINE_WORKER,
      useExisting: UploadPipelineWorkerAdapter,
    },
    {
      provide: UploadPoliciesUseCase,
      useFactory: (
        worker: UploadPipelineWorkerAdapter,
        config: ConfigService,
      ) =>
        new UploadPoliciesUseCase(worker, config.getOrThrow<string>('MONGODB_URL')),
      inject: [UploadPipelineWorkerAdapter, ConfigService],
    },
    {
      provide: SearchPoliciesByUsernameUseCase,
      useFactory: (
        users: UserPersistencePort,
        policies: PolicyPersistencePort,
      ) => new SearchPoliciesByUsernameUseCase(users, policies),
      inject: [USER_PERSISTENCE, POLICY_PERSISTENCE],
    },
    {
      provide: AggregateUsersWithPoliciesUseCase,
      useFactory: (users: UserPersistencePort) =>
        new AggregateUsersWithPoliciesUseCase(users),
      inject: [USER_PERSISTENCE],
    },
  ],
})
export class PoliciesModule {}