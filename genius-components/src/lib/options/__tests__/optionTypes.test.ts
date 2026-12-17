import { describe, expect, test } from 'bun:test';

import { KNOWN_OPTION_TYPES } from '../optionTypes';

describe('KNOWN_OPTION_TYPES: a flat list of option type identifiers', () => {
  test('every entry is a non-empty string', () => {
    expect(
      KNOWN_OPTION_TYPES.every(
        (type) => typeof type === 'string' && type.length > 0,
      ),
    ).toBe(true);
  });

  test('every entry is unique', () => {
    expect(new Set(KNOWN_OPTION_TYPES).size).toBe(KNOWN_OPTION_TYPES.length);
  });

  test('includes the primitive option types widgets rely on', () => {
    expect(KNOWN_OPTION_TYPES).toEqual(
      expect.arrayContaining(['string', 'number', 'boolean', 'array']),
    );
  });

  test('includes non-identifier-style entries used as literal type tags', () => {
    expect(KNOWN_OPTION_TYPES).toContain('() => ReactNode');
  });
});
