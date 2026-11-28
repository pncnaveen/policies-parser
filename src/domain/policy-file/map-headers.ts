import {
  CANONICAL_COLUMNS,
  type CanonicalColumn,
  type PolicyFileRow,
} from './canonical-columns.js';

const canonicalByLower = new Map<string, CanonicalColumn>(
  CANONICAL_COLUMNS.map((name) => [name.toLowerCase(), name]),
);

export const buildHeaderIndex = (
  rawHeaders: string[],
): Map<CanonicalColumn, number> | null => {
  const columnIndex = new Map<CanonicalColumn, number>();
  for (let i = 0; i < rawHeaders.length; i++) {
    const canonical = canonicalByLower.get(rawHeaders[i]!.trim().toLowerCase());
    if (canonical && !columnIndex.has(canonical)) {
      columnIndex.set(canonical, i);
    }
  }
  for (const required of CANONICAL_COLUMNS) {
    if (!columnIndex.has(required)) {
      return null;
    }
  }
  return columnIndex;
};

export const rowFromCells = (
  cells: string[],
  index: Map<CanonicalColumn, number>,
): PolicyFileRow => {
  const row = {} as PolicyFileRow;
  for (const col of CANONICAL_COLUMNS) {
    const i = index.get(col)!;
    row[col] = (cells[i] ?? '').trim();
  }
  return row;
};