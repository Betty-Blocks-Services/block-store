import { describe, expect, test } from 'bun:test';

import { parseScalar, stringifyScalar } from '../scalarCodec';

describe('parseScalar', () => {
  test('parses a numeric string into a number', () => {
    expect(parseScalar('42')).toBe(42);
  });

  test('parses a boolean string into a boolean', () => {
    expect(parseScalar('true')).toBe(true);
  });

  test('parses a JSON object string into an object', () => {
    expect(parseScalar('{"a":1}')).toEqual({ a: 1 });
  });

  test('keeps unparsable text as the original string', () => {
    expect(parseScalar('hello world')).toBe('hello world');
  });

  test('an empty string is not valid JSON and is kept as-is', () => {
    expect(parseScalar('')).toBe('');
  });
});

describe('stringifyScalar', () => {
  test('returns a string value unchanged', () => {
    expect(stringifyScalar('hello world')).toBe('hello world');
  });

  test('JSON-stringifies a number', () => {
    expect(stringifyScalar(42)).toBe('42');
  });

  test('JSON-stringifies a boolean', () => {
    expect(stringifyScalar(true)).toBe('true');
  });

  test('JSON-stringifies an object', () => {
    expect(stringifyScalar({ a: 1 })).toBe('{"a":1}');
  });

  test('JSON.stringify of undefined yields undefined, not a string', () => {
    expect(stringifyScalar(undefined)).toBeUndefined();
  });
});
