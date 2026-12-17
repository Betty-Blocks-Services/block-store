import { describe, expect, test } from 'bun:test';

import { parseJsonArray, parseJsonObject } from '../parseJson';

describe('parseJsonArray', () => {
  test('parses a valid array', () => {
    expect(parseJsonArray<number>('[1, 2, 3]')).toEqual([1, 2, 3]);
  });

  test('an empty string defaults to an empty array', () => {
    expect(parseJsonArray('')).toEqual([]);
  });

  test('a non-array json value yields null', () => {
    expect(parseJsonArray('{"a":1}')).toBeNull();
  });

  test('malformed json yields null', () => {
    expect(parseJsonArray('not json')).toBeNull();
  });
});

describe('parseJsonObject', () => {
  test('parses a valid object', () => {
    expect(parseJsonObject<number>('{"a":1}')).toEqual({ a: 1 });
  });

  test('an empty string defaults to an empty object', () => {
    expect(parseJsonObject('')).toEqual({});
  });

  test('an array json value yields null', () => {
    expect(parseJsonObject('[1,2]')).toBeNull();
  });

  test('a null json value yields null', () => {
    expect(parseJsonObject('null')).toBeNull();
  });

  test('malformed json yields null', () => {
    expect(parseJsonObject('not json')).toBeNull();
  });
});
