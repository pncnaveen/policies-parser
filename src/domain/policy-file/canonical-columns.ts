export const CANONICAL_COLUMNS = [
  'firstname',
  'userType',
  'dob',
  'address',
  'phone',
  'state',
  'zip',
  'email',
  'gender',
  'agent',
  'account_name',
  'category_name',
  'company_name',
  'policy_number',
  'policy_start_date',
  'policy_end_date',
] as const;

export type CanonicalColumn = (typeof CANONICAL_COLUMNS)[number];

export type PolicyFileRow = Record<CanonicalColumn, string>;

export const ALLOWED_EXTENSIONS = ['.csv', '.tsv', '.xlsx'] as const;

export type UploadErrorCode =
  | 'invalid file type'
  | 'missing required column'
  | 'invalid date value';

export type UploadSuccess = { ok: true; count: number };

export type UploadFailure = { ok: false; error: UploadErrorCode };

export type UploadOutcome = UploadSuccess | UploadFailure;