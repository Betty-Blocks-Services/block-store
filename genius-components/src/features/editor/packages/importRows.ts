import type {
  DependencyImportBinding,
  DependencySpec,
} from '@/lib/dependencies';

export interface ImportRow {
  asValue: string;
  extras: Record<string, unknown>;
  id: string;
  importRaw: unknown;
  importTouched: boolean;
  importValue: string;
}

export const EMPTY_IMPORT_ROW: Omit<ImportRow, 'id'> = {
  asValue: '',
  extras: {},
  importRaw: undefined,
  importTouched: false,
  importValue: '',
};

export const isPlainRecord = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const formatImportValue = (value: unknown): string => {
  if (value === undefined) return '';
  if (typeof value === 'string') return value;

  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item : JSON.stringify(item)))
      .join(', ');
  }

  return JSON.stringify(value);
};

export const parseImportValue = (
  text: string,
): DependencyImportBinding | undefined => {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  if (trimmed === 'default' || trimmed === '*') return trimmed;

  const names = trimmed
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name.length > 0);

  return names.length > 0 ? names : undefined;
};

export const toImportRow = (
  entry: unknown,
  createId: () => string,
): ImportRow => {
  if (isPlainRecord(entry)) {
    const { as, import: importField, ...extras } = entry;
    return {
      asValue: typeof as === 'string' ? as : '',
      extras,
      id: createId(),
      importRaw: importField,
      importTouched: false,
      importValue: formatImportValue(importField),
    };
  }

  return {
    ...EMPTY_IMPORT_ROW,
    id: createId(),
    importValue: typeof entry === 'string' ? entry : JSON.stringify(entry),
  };
};

export const fromImportRow = (row: ImportRow): unknown => {
  const asValue = row.asValue.trim();
  if (!asValue) return undefined;

  const importField = row.importTouched
    ? parseImportValue(row.importValue)
    : row.importRaw;

  return {
    ...row.extras,
    as: asValue,
    ...(importField !== undefined ? { import: importField } : {}),
  };
};

export const fromImportRows = (rows: ImportRow[]): unknown[] =>
  rows.map(fromImportRow).filter((entry) => entry !== undefined);

export const isDependencySpec = (value: unknown): value is DependencySpec =>
  typeof value === 'object' &&
  value !== null &&
  'package' in value &&
  typeof value.package === 'string';
