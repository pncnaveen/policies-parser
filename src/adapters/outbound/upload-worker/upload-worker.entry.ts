import { parentPort, workerData } from 'worker_threads';
import { persistValidatedRows } from '../../../application/upload/persist-validated-rows.js';
import type { UploadWorkerInput } from '../../../application/ports/outbound/upload-pipeline-worker.port.js';
import type { UploadOutcome } from '../../../domain/policy-file/canonical-columns.js';
import { validatePolicyRows } from '../../../domain/policy-file/validate-rows.js';
import { createDb } from '../../../prisma/db.js';
import { WorkerPolicyUploadRepository } from '../persistence/prisma/repositories/worker-policy-upload.repository.js';
import { parsePolicyFile } from './parse-policy-file.js';

const runUpload = async (input: UploadWorkerInput): Promise<UploadOutcome> => {
  const parsed = parsePolicyFile(input.buffer, input.filename);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  const validationError = validatePolicyRows(parsed.rows);
  if (validationError) {
    return validationError;
  }
  const workerDb = createDb(input.mongoUrl);
  try {
    const repo = new WorkerPolicyUploadRepository(workerDb);
    const count = await persistValidatedRows(parsed.rows, repo);
    return { ok: true, count };
  } finally {
    await workerDb.close();
  }
};

const input = workerData as UploadWorkerInput;

runUpload(input)
  .then((result) => {
    parentPort?.postMessage(result);
  })
  .catch((error: unknown) => {
    console.error('Upload worker failed', error);
    process.exit(1);
  });