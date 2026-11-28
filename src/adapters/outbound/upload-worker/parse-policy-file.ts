import * as XLSX from 'xlsx';
import type {
  CanonicalColumn,
  PolicyFileRow,
  UploadErrorCode,
} from '../../../domain/policy-file/canonical-columns.js';
import {
  buildHeaderIndex,
  rowFromCells,
} from '../../../domain/policy-file/map-headers.js';
import { extensionFromFilename } from '../../../domain/policy-file/resolve-extension.js';
import { spreadsheetDateCellToIso } from './spreadsheet-date-cell.js';

const DATE_COLUMNS: CanonicalColumn[] = [
  'dob',
  'policy_start_date',
  'policy_end_date',
];

const toBuffer = (input: Buffer | Uint8Array): Buffer =>
  Buffer.isBuffer(input) ? input : Buffer.from(input);

const spreadsheetCellToString = (cell: string | number | Date | null): string =>
  String(cell ?? '').trim();

const sheetTableFromWorkbook = (
  workbook: XLSX.WorkBook,
): { ok: true; rows: PolicyFileRow[] } | { ok: false } => {
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return { ok: false };
  }
  const sheet = workbook.Sheets[sheetName]!;
  const table = XLSX.utils.sheet_to_json<(string | number | Date | null)[]>(sheet, {
    header: 1,
    raw: true,
    defval: '',
  });
  if (table.length === 0) {
    return { ok: false };
  }
  const headers = table[0]!.map((cell) => String(cell ?? '').trim());
  const headerIndex = buildHeaderIndex(headers);
  if (!headerIndex) {
    return { ok: false };
  }
  const rows: PolicyFileRow[] = [];
  for (let i = 1; i < table.length; i++) {
    const line = table[i] ?? [];
    const cells = line.map((cell) => spreadsheetCellToString(cell));
    for (const col of DATE_COLUMNS) {
      const colIndex = headerIndex.get(col)!;
      cells[colIndex] = spreadsheetDateCellToIso(line[colIndex] ?? '');
    }
    rows.push(rowFromCells(cells, headerIndex));
  }
  return { ok: true, rows };
};

const readWorkbook = (
  buffer: Buffer | Uint8Array,
  ext: '.csv' | '.tsv' | '.xlsx',
): XLSX.WorkBook => {
  const data = toBuffer(buffer);
  const base: XLSX.ParsingOptions = {
    type: 'buffer',
    cellDates: true,
  };
  if (ext === '.csv') {
    return XLSX.read(data, { ...base, FS: ',' });
  }
  if (ext === '.tsv') {
    return XLSX.read(data, { ...base, FS: '\t' });
  }
  return XLSX.read(data, base);
};

export const parsePolicyFile = (
  buffer: Buffer | Uint8Array,
  filename: string,
):
  | { ok: true; rows: PolicyFileRow[] }
  | { ok: false; error: UploadErrorCode } => {
  const ext = extensionFromFilename(filename);
  if (ext !== '.csv' && ext !== '.tsv' && ext !== '.xlsx') {
    return { ok: false, error: 'invalid file type' };
  }
  let workbook: XLSX.WorkBook;
  try {
    workbook = readWorkbook(buffer, ext);
  } catch {
    return { ok: false, error: 'missing required column' };
  }
  const parsed = sheetTableFromWorkbook(workbook);
  if (!parsed.ok) {
    return { ok: false, error: 'missing required column' };
  }
  return parsed;
};