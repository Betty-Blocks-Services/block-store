import { describe, expect, test } from 'bun:test';

import {
  EMPTY_IMPORT_ROW,
  formatImportValue,
  fromImportRow,
  fromImportRows,
  isDependencySpec,
  isPlainRecord,
  parseImportValue,
  toImportRow,
  type ImportRow,
} from '../importRows';

const createIncrementingId = (): (() => string) => {
  let counter = 0;
  return () => {
    counter += 1;
    return `row-${counter}`;
  };
};

describe('isPlainRecord', () => {
  test('true for a plain object', () => {
    expect(isPlainRecord({ as: 'X' })).toBe(true);
  });

  test('false for an array', () => {
    expect(isPlainRecord(['X'])).toBe(false);
  });

  test('false for null', () => {
    expect(isPlainRecord(null)).toBe(false);
  });

  test('false for a primitive', () => {
    expect(isPlainRecord('X')).toBe(false);
  });
});

describe('formatImportValue', () => {
  test('returns an empty string for undefined', () => {
    expect(formatImportValue(undefined)).toBe('');
  });

  test('returns a string value unchanged', () => {
    expect(formatImportValue('default')).toBe('default');
  });

  test('joins an array of plain strings with ", "', () => {
    expect(formatImportValue(['a', 'b'])).toBe('a, b');
  });

  test('stringifies non-string array entries', () => {
    expect(formatImportValue(['a', { named: 'b' }])).toBe('a, {"named":"b"}');
  });

  test('stringifies any other value', () => {
    expect(formatImportValue({ default: 'X' })).toBe('{"default":"X"}');
  });
});

describe('parseImportValue', () => {
  test('returns undefined for a blank string', () => {
    expect(parseImportValue('   ')).toBeUndefined();
  });

  test('recognizes the "default" keyword', () => {
    expect(parseImportValue('default')).toBe('default');
  });

  test('recognizes the "*" keyword', () => {
    expect(parseImportValue('*')).toBe('*');
  });

  test('splits a comma-separated list of names, trimming whitespace', () => {
    expect(parseImportValue('a, b ,  c')).toEqual(['a', 'b', 'c']);
  });

  test('returns undefined when the list has no non-empty names', () => {
    expect(parseImportValue(' , , ')).toBeUndefined();
  });
});

describe('toImportRow', () => {
  test('builds a row from a plain record entry, extracting as/import into extras', () => {
    const createId = createIncrementingId();

    const row = toImportRow(
      { as: 'Debounce', import: 'default', extra: true },
      createId,
    );

    expect(row).toEqual({
      asValue: 'Debounce',
      extras: { extra: true },
      id: 'row-1',
      importRaw: 'default',
      importTouched: false,
      importValue: 'default',
    });
  });

  test('defaults asValue to an empty string when "as" is missing or not a string', () => {
    const createId = createIncrementingId();

    const row = toImportRow({ import: 'default' }, createId);

    expect(row.asValue).toBe('');
  });

  test('falls back to the empty row shape for a string entry', () => {
    const createId = createIncrementingId();

    const row = toImportRow('bare-specifier', createId);

    expect(row).toEqual({
      ...EMPTY_IMPORT_ROW,
      id: 'row-1',
      importValue: 'bare-specifier',
    });
  });

  test('falls back to the empty row shape and JSON-stringifies a non-string, non-record entry', () => {
    const createId = createIncrementingId();

    const row = toImportRow(42, createId);

    expect(row).toEqual({
      ...EMPTY_IMPORT_ROW,
      id: 'row-1',
      importValue: '42',
    });
  });

  test('calls the id factory to produce the row id', () => {
    const createId = createIncrementingId();

    const first = toImportRow('a', createId);
    const second = toImportRow('b', createId);

    expect(first.id).toBe('row-1');
    expect(second.id).toBe('row-2');
  });
});

describe('fromImportRow', () => {
  test('returns undefined when asValue is blank', () => {
    const row: ImportRow = { ...EMPTY_IMPORT_ROW, id: 'row-1', asValue: '  ' };

    expect(fromImportRow(row)).toBeUndefined();
  });

  test('uses the parsed importValue when the row has been touched', () => {
    const row: ImportRow = {
      ...EMPTY_IMPORT_ROW,
      id: 'row-1',
      asValue: 'Debounce',
      importTouched: true,
      importValue: 'default',
    };

    expect(fromImportRow(row)).toEqual({ as: 'Debounce', import: 'default' });
  });

  test('uses the raw import value when the row has not been touched', () => {
    const row: ImportRow = {
      ...EMPTY_IMPORT_ROW,
      id: 'row-1',
      asValue: 'Debounce',
      importRaw: ['a', 'b'],
      importTouched: false,
    };

    expect(fromImportRow(row)).toEqual({
      as: 'Debounce',
      import: ['a', 'b'],
    });
  });

  test('omits the import field when it resolves to undefined', () => {
    const row: ImportRow = {
      ...EMPTY_IMPORT_ROW,
      id: 'row-1',
      asValue: 'Debounce',
      importTouched: true,
      importValue: '',
    };

    expect(fromImportRow(row)).toEqual({ as: 'Debounce' });
  });

  test('spreads extras alongside as/import', () => {
    const row: ImportRow = {
      asValue: 'Debounce',
      extras: { subpath: './debounce' },
      id: 'row-1',
      importRaw: 'default',
      importTouched: false,
      importValue: 'default',
    };

    expect(fromImportRow(row)).toEqual({
      subpath: './debounce',
      as: 'Debounce',
      import: 'default',
    });
  });
});

describe('fromImportRows', () => {
  test('maps rows to their serialized form and drops blank-as rows', () => {
    const rows: ImportRow[] = [
      {
        ...EMPTY_IMPORT_ROW,
        id: 'row-1',
        asValue: 'Debounce',
        importRaw: 'default',
        importValue: 'default',
      },
      { ...EMPTY_IMPORT_ROW, id: 'row-2', asValue: '' },
    ];

    expect(fromImportRows(rows)).toEqual([
      { as: 'Debounce', import: 'default' },
    ]);
  });
});

describe('isDependencySpec', () => {
  test('true for an object with a string package field', () => {
    expect(isDependencySpec({ package: 'lodash' })).toBe(true);
  });

  test('false for null', () => {
    expect(isDependencySpec(null)).toBe(false);
  });

  test('false for a non-object', () => {
    expect(isDependencySpec('lodash')).toBe(false);
  });

  test('false when the package field is missing', () => {
    expect(isDependencySpec({})).toBe(false);
  });

  test('false when the package field is not a string', () => {
    expect(isDependencySpec({ package: 42 })).toBe(false);
  });
});
