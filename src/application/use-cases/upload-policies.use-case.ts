import type { UploadOutcome } from '../../domain/policy-file/canonical-columns.js';
import { validateExtension } from '../../domain/policy-file/resolve-extension.js';
import type { UploadPipelineWorkerPort } from '../ports/outbound/upload-pipeline-worker.port.js';

export class UploadPoliciesUseCase {
  constructor(
    private readonly worker: UploadPipelineWorkerPort,
    private readonly mongoUrl: string,
  ) {}

  async execute(buffer: Buffer, filename: string): Promise<UploadOutcome> {
    const extError = validateExtension(filename);
    if (extError) {
      return extError;
    }
    return this.worker.run({ buffer, filename, mongoUrl: this.mongoUrl });
  }
}