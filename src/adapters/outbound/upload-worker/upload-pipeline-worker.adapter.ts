import { Injectable } from '@nestjs/common';
import { Worker } from 'worker_threads';
import { fileURLToPath } from 'node:url';
import type {
  UploadPipelineWorkerPort,
  UploadWorkerInput,
} from '../../../application/ports/outbound/upload-pipeline-worker.port.js';
import type { UploadOutcome } from '../../../domain/policy-file/canonical-columns.js';

const workerScriptUrl = new URL('./upload-worker.entry.js', import.meta.url);

@Injectable()
export class UploadPipelineWorkerAdapter implements UploadPipelineWorkerPort {
  run(input: UploadWorkerInput): Promise<UploadOutcome> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(fileURLToPath(workerScriptUrl), {
        workerData: input,
      });
      let settled = false;
      const finish = (handler: () => void) => {
        if (!settled) {
          settled = true;
          handler();
        }
      };
     
      worker.once('message', (message: UploadOutcome) =>
        finish(() => resolve(message)),
      );
      worker.once('error', (err) => finish(() => reject(err)));
      worker.once('exit', (code) => {
        if (settled) {
          return;
        }
        if (code !== 0) {
          finish(() => reject(new Error(`Upload worker exited with code ${code}`)));
          return;
        }
        finish(() => reject(new Error('Upload worker exited without a result')));
      });
    });
  }
}