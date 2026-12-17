import { describe, expect, test } from 'bun:test';

import {
  formatInteractionIndex,
  parseInteractionIndex,
} from '../interactionIndexField';

describe('parseInteractionIndex', () => {
  test.each([
    ['', 3, undefined],
    ['   ', 3, undefined],
    ['0', undefined, 0],
    ['3', undefined, 3],
    [' 5 ', undefined, 5],
    ['12.', 12, 12],
    ['-', 3, 3],
    ['abc', undefined, undefined],
    ['-1', 3, 3],
    ['1.5', 3, 3],
    ['1e3', 3, 3],
  ])('parses %j (current %j) as %j', (raw, current, expected) => {
    expect(parseInteractionIndex(raw, current)).toBe(expected);
  });
});

describe('formatInteractionIndex', () => {
  test('formats undefined as an empty string', () => {
    expect(formatInteractionIndex(undefined)).toBe('');
  });

  test('formats zero as "0", not an empty string', () => {
    expect(formatInteractionIndex(0)).toBe('0');
  });

  test('round-trips a value through parse then format', () => {
    expect(formatInteractionIndex(parseInteractionIndex('7', undefined))).toBe(
      '7',
    );
  });

  test('round-trips undefined through format then parse', () => {
    expect(
      parseInteractionIndex(formatInteractionIndex(undefined), undefined),
    ).toBe(undefined);
  });

  test('an empty input still clears an existing current value', () => {
    expect(parseInteractionIndex('', 5)).toBe(undefined);
  });
});
