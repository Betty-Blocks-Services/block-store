import { describe, expect, test } from 'bun:test';

import { occurrenceOfOptionId } from '../optionOccurrence';

const paramsJson = JSON.stringify([
  { name: 'title', type: 'TEXT' },
  { name: '', type: 'TEXT' },
  { name: 'title', type: 'NUMBER' },
  { name: '', type: 'TEXT' },
]);

describe('occurrenceOfOptionId', () => {
  test('returns 0 for the first option carrying a name', () => {
    expect(occurrenceOfOptionId(paramsJson, 'opt-0')).toBe(0);
  });

  test('counts earlier same-name options to disambiguate duplicates', () => {
    expect(occurrenceOfOptionId(paramsJson, 'opt-2')).toBe(1);
  });

  test('treats nameless options as their own occurrence group', () => {
    expect(occurrenceOfOptionId(paramsJson, 'opt-1')).toBe(0);
    expect(occurrenceOfOptionId(paramsJson, 'opt-3')).toBe(1);
  });

  test('returns undefined for a malformed option id', () => {
    expect(occurrenceOfOptionId(paramsJson, 'cat-0')).toBeUndefined();
  });

  test('returns undefined for an out-of-range index', () => {
    expect(occurrenceOfOptionId(paramsJson, 'opt-9')).toBeUndefined();
  });

  test('returns undefined when params is not a JSON array', () => {
    expect(occurrenceOfOptionId('not json', 'opt-0')).toBeUndefined();
  });
});
