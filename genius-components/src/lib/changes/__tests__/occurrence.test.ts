import { describe, expect, test } from 'bun:test';

import {
  buildOccurrenceSuffix,
  countMatching,
  findNthMatch,
  findNthMatchIndex,
  removeNthMatch,
} from '../occurrence';

describe('buildOccurrenceSuffix', () => {
  test('returns an empty string when the group has a single occurrence', () => {
    expect(buildOccurrenceSuffix(0, 1)).toBe('');
  });

  test('returns an empty string when the group is empty', () => {
    expect(buildOccurrenceSuffix(0, 0)).toBe('');
  });

  test('returns a 1-based suffix for the first occurrence of a duplicated group', () => {
    expect(buildOccurrenceSuffix(0, 2)).toBe('#1');
  });

  test('returns a 1-based suffix for later occurrences of a duplicated group', () => {
    expect(buildOccurrenceSuffix(1, 2)).toBe('#2');
    expect(buildOccurrenceSuffix(2, 3)).toBe('#3');
  });
});

describe('countMatching', () => {
  test('counts items matching a key', () => {
    const items = ['a', 'b', 'a', 'c'];

    expect(countMatching(items, 'a', (item) => item)).toBe(2);
    expect(countMatching(items, 'c', (item) => item)).toBe(1);
    expect(countMatching(items, 'missing', (item) => item)).toBe(0);
  });

  test('returns 0 for an empty array', () => {
    expect(countMatching([], 'a', (item: string) => item)).toBe(0);
  });
});

describe('findNthMatchIndex', () => {
  test('returns -1 for an empty array', () => {
    expect(findNthMatchIndex([], () => true, 0)).toBe(-1);
  });

  test('finds the index of the nth match among filtered candidates', () => {
    const items = ['x', 'a', 'x', 'a', 'x'];
    const isA = (item: string): boolean => item === 'a';

    expect(findNthMatchIndex(items, isA, 0)).toBe(1);
    expect(findNthMatchIndex(items, isA, 1)).toBe(3);
  });

  test('returns -1 when the occurrence index is out of range', () => {
    const items = ['a', 'b', 'a'];
    const isA = (item: string): boolean => item === 'a';

    expect(findNthMatchIndex(items, isA, 5)).toBe(-1);
  });
});

describe('findNthMatch', () => {
  test('returns undefined for an empty array', () => {
    expect(findNthMatch([], () => true, 0)).toBeUndefined();
  });

  test('returns the nth matching item', () => {
    const items = [
      { key: 'a', value: 1 },
      { key: 'b', value: 2 },
      { key: 'a', value: 3 },
    ];
    const isA = (item: { key: string }): boolean => item.key === 'a';

    expect(findNthMatch(items, isA, 0)).toEqual({ key: 'a', value: 1 });
    expect(findNthMatch(items, isA, 1)).toEqual({ key: 'a', value: 3 });
  });

  test('returns undefined when the occurrence index is out of range', () => {
    const items = [{ key: 'a' }, { key: 'a' }];
    const isA = (item: { key: string }): boolean => item.key === 'a';

    expect(findNthMatch(items, isA, 2)).toBeUndefined();
  });
});

describe('removeNthMatch', () => {
  test('returns an empty array unchanged', () => {
    expect(removeNthMatch([], () => true, 0)).toEqual([]);
  });

  test('removes only the nth matching item, preserving the rest in order', () => {
    const items = ['a', 'b', 'a', 'c'];
    const isA = (item: string): boolean => item === 'a';

    expect(removeNthMatch(items, isA, 1)).toEqual(['a', 'b', 'c']);
    expect(removeNthMatch(items, isA, 0)).toEqual(['b', 'a', 'c']);
  });

  test('returns a copy of the original items when the occurrence index is out of range', () => {
    const items = ['a', 'b', 'a'];
    const isA = (item: string): boolean => item === 'a';

    const result = removeNthMatch(items, isA, 9);

    expect(result).toEqual(items);
    expect(result).not.toBe(items);
  });
});
