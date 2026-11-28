import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UPLOAD_PIPELINE_WORKER } from '../../../../application/ports/outbound/upload.tokens.js';
import { UploadPoliciesUseCase } from '../../../../application/use-cases/upload-policies.use-case.js';
import { UploadPipelineWorkerAdapter } from '../../../outbound/upload-worker/upload-pipeline-worker.adapter.js';
import { PoliciesUploadController } from './policies-upload.controller.js';

@Module({
  controllers: [PoliciesUploadController],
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
  ],
})
export class PoliciesUploadModule {}