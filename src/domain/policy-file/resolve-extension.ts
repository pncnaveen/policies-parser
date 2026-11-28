import { ALLOWED_EXTENSIONS, type UploadFailure } from './canonical-columns.js';

export const extensionFromFilename = (filename: string): string => {
  const dot = filename.lastIndexOf('.');
  if (dot < 0) {
    return '';
  }
  return filename.slice(dot).toLowerCase();
};

export const validateExtension = (
  filename: string,
): UploadFailure | null => {
  const ext = extensionFromFilename(filename);
  if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
    return { ok: false, error: 'invalid file type' };
  }
  return null;
};