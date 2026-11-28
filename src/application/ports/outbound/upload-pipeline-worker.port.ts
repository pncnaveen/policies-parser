import type { UploadOutcome } from '../../../domain/policy-file/canonical-columns.js';

export type UploadWorkerInput = {
  buffer: Buffer | Uint8Array;
  filename: string;
  mongoUrl: string;
};

export interface UploadPipelineWorkerPort {
  run(input: UploadWorkerInput): Promise<UploadOutcome>;
}