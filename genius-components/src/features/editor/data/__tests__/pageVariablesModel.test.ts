import { describe, expect, test } from 'bun:test';

import type { PageVariable } from '@/shared';
import {
  getKindOptions,
  nextVariableKey,
  renameKey,
} from '../pageVariablesModel';

describe('getKindOptions', () => {
  test('returns the known kinds when the current kind is already known', () => {
    expect(getKindOptions('STRING')).toEqual(['BOOLEAN', 'STRING', 'NUMBER']);
  });

  test('appends an unknown current kind to the known kinds', () => {
    expect(getKindOptions('OBJECT')).toEqual([
      'BOOLEAN',
      'STRING',
      'NUMBER',
      'OBJECT',
    ]);
  });
});

describe('nextVariableKey', () => {
  test('returns pageVariable1 when there are no existing keys', () => {
    expect(nextVariableKey([])).toBe('pageVariable1');
  });

  test('picks the next free suffix after the existing count', () => {
    expect(nextVariableKey(['pageVariable1'])).toBe('pageVariable2');
  });

  test('skips past a taken suffix when the count-based guess collides', () => {
    expect(nextVariableKey(['pageVariable2'])).toBe('pageVariable3');
  });

  test('keeps incrementing past multiple consecutive taken suffixes', () => {
    expect(
      nextVariableKey(['pageVariable2', 'pageVariable3', 'pageVariable4']),
    ).toBe('pageVariable5');
  });
});

describe('renameKey', () => {
  const record: Record<string, PageVariable> = {
    a: { kind: 'STRING', name: 'A' },
    b: { kind: 'NUMBER', name: 'B' },
  };

  test('renames the key while preserving its value and the order of the others', () => {
    expect(renameKey(record, 'a', 'renamed')).toEqual({
      b: { kind: 'NUMBER', name: 'B' },
      renamed: { kind: 'STRING', name: 'A' },
    });
  });

  test('returns null for an empty next key', () => {
    expect(renameKey(record, 'a', '')).toBeNull();
  });

  test('returns null when the next key equals the current key (no-op)', () => {
    expect(renameKey(record, 'a', 'a')).toBeNull();
  });

  test('returns null when the next key collides with an existing key', () => {
    expect(renameKey(record, 'a', 'b')).toBeNull();
  });
});
