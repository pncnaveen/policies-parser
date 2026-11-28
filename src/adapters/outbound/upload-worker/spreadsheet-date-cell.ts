import * as XLSX from 'xlsx';

const SLASH_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/;

/** Excel-style two-digit year: 30–99 → 19xx, 00–29 → 20xx */
const expandTwoDigitYear = (yy: number): number =>
  yy >= 30 ? 1900 + yy : 2000 + yy;

const pad2 = (n: number): string => String(n).padStart(2, '0');

export const formatUtcDateOnly = (date: Date): string => date.toISOString().slice(0, 10);

const formatPartsToIso = (year: number, month: number, day: number): string | null => {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
};

const slashDisplayToIso = (raw: string): string | null => {
  const slash = SLASH_DATE.exec(raw.trim());
  if (!slash) {
    return null;
  }
  const month = Number(slash[1]);
  const day = Number(slash[2]);
  let year = Number(slash[3]);
  if (year < 100) {
    year = expandTwoDigitYear(year);
  }
  return formatPartsToIso(year, month, day);
};

/** Turn SheetJS cell values into `YYYY-MM-DD` for date columns before domain validation. */
export const spreadsheetDateCellToIso = (
  cell: string | number | Date | null,
): string => {
  if (cell instanceof Date) {
    return formatUtcDateOnly(cell);
  }
  if (typeof cell === 'number' && Number.isFinite(cell)) {
    const parts = XLSX.SSF.parse_date_code(cell);
    if (parts) {
      const iso = formatPartsToIso(parts.y, parts.m, parts.d);
      if (iso) {
        return iso;
      }
    }
  }
  const text = String(cell ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }
  const fromSlash = slashDisplayToIso(text);
  return fromSlash ?? text;
};