import { describe, expect, test } from 'bun:test';

import { flattenTheme, isPlainRecord } from '../flattenTheme';

const flattenThemeVariables = (
  obj: Record<string, unknown>,
  prefix: string,
  parentKey?: string,
): Record<string, unknown> =>
  Object.fromEntries(Object.entries(flattenTheme(obj, prefix, parentKey)));

describe('isPlainRecord', () => {
  test('accepts a plain object', () => {
    expect(isPlainRecord({ a: 1 })).toBe(true);
  });

  test('rejects an array', () => {
    expect(isPlainRecord([1, 2])).toBe(false);
  });

  test('rejects null', () => {
    expect(isPlainRecord(null)).toBe(false);
  });

  test('rejects a primitive', () => {
    expect(isPlainRecord('a')).toBe(false);
  });
});

describe('flattenTheme', () => {
  test('flattens a nested theme into dashed CSS variable names', () => {
    expect(flattenThemeVariables({ color: { primary: '#000' } }, '--')).toEqual(
      { '--color-primary': '#000' },
    );
  });

  test('flattens multiple nesting levels', () => {
    expect(
      flattenThemeVariables({ text: { color: { title1: '#111' } } }, '--'),
    ).toEqual({ '--text-color-title1': '#111' });
  });

  test('keeps a top-level primitive value as-is', () => {
    expect(flattenThemeVariables({ radius: '4px' }, '--')).toEqual({
      '--radius': '4px',
    });
  });

  test('skips an at-rule key entirely, including its nested values', () => {
    expect(
      flattenThemeVariables(
        { color: 'red', '@media (min-width: 600px)': { color: 'blue' } },
        '--',
      ),
    ).toEqual({ '--color': 'red' });
  });

  test('skips an ampersand-selector key', () => {
    expect(
      flattenThemeVariables(
        { '&:hover': { color: 'blue' }, color: 'red' },
        '--',
      ),
    ).toEqual({ '--color': 'red' });
  });

  test('skips a pseudo-selector key', () => {
    expect(
      flattenThemeVariables(
        { ':hover': { color: 'blue' }, color: 'red' },
        '--',
      ),
    ).toEqual({ '--color': 'red' });
  });

  test('honors a custom prefix', () => {
    expect(flattenThemeVariables({ color: 'red' }, '$')).toEqual({
      $color: 'red',
    });
  });
});
