import { describe, expect, test } from 'bun:test';

import type { WidgetParam } from '@/shared';
import {
  resolveAuthoredValue,
  resolveControlKind,
  toDisplayString,
} from '../popoutControlHelpers';

const makeOption = (overrides: Partial<WidgetParam> = {}): WidgetParam => ({
  name: 'option',
  type: 'variable',
  ...overrides,
});

describe('resolveControlKind', () => {
  test('returns select when values are present', () => {
    expect(resolveControlKind(makeOption({ values: ['a', 'b'] }))).toBe(
      'select',
    );
  });

  test('an empty values array is not treated as a select', () => {
    expect(resolveControlKind(makeOption({ values: [] }))).not.toBe('select');
  });

  test('values take priority over the declared type', () => {
    expect(
      resolveControlKind(makeOption({ type: 'toggle', values: ['a'] })),
    ).toBe('select');
  });

  test('recognizes boolean and toggle types', () => {
    expect(resolveControlKind(makeOption({ type: 'boolean' }))).toBe('boolean');
    expect(resolveControlKind(makeOption({ type: 'toggle' }))).toBe('boolean');
  });

  test('recognizes number and decimal types', () => {
    expect(resolveControlKind(makeOption({ type: 'number' }))).toBe('number');
    expect(resolveControlKind(makeOption({ type: 'decimal' }))).toBe('number');
  });

  test('falls back to text for unrecognized types', () => {
    expect(resolveControlKind(makeOption({ type: 'variable' }))).toBe('text');
    expect(resolveControlKind(makeOption({ type: 'schemaProperty' }))).toBe(
      'text',
    );
  });
});

describe('toDisplayString', () => {
  test('returns strings unchanged', () => {
    expect(toDisplayString('hello')).toBe('hello');
    expect(toDisplayString('')).toBe('');
  });

  test('converts numbers to their string form', () => {
    expect(toDisplayString(42)).toBe('42');
    expect(toDisplayString(0)).toBe('0');
  });

  test('returns an empty string for null and undefined', () => {
    expect(toDisplayString(null)).toBe('');
    expect(toDisplayString(undefined)).toBe('');
  });

  test('serializes other values as JSON', () => {
    expect(toDisplayString(true)).toBe('true');
    expect(toDisplayString({ a: 1 })).toBe('{"a":1}');
    expect(toDisplayString(['a', 'b'])).toBe('["a","b"]');
  });
});

describe('resolveAuthoredValue', () => {
  test('returns non-string values unchanged', () => {
    expect(resolveAuthoredValue(makeOption({ value: true }))).toBe(true);
    expect(resolveAuthoredValue(makeOption({ value: 42 }))).toBe(42);
    expect(resolveAuthoredValue(makeOption({ value: undefined }))).toBe(
      undefined,
    );
  });

  test('parses a string value that contains valid JSON', () => {
    expect(resolveAuthoredValue(makeOption({ value: '42' }))).toBe(42);
    expect(resolveAuthoredValue(makeOption({ value: 'true' }))).toBe(true);
    expect(resolveAuthoredValue(makeOption({ value: '["a","b"]' }))).toEqual([
      'a',
      'b',
    ]);
  });

  test('returns the raw string when it is not valid JSON', () => {
    expect(resolveAuthoredValue(makeOption({ value: 'Drop files here' }))).toBe(
      'Drop files here',
    );
  });

  test('returns an empty string as-is when JSON.parse would fail', () => {
    expect(resolveAuthoredValue(makeOption({ value: '' }))).toBe('');
  });
});
