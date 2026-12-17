import { describe, expect, test } from 'bun:test';

import { jssValidator } from '../jssValidator';

describe('jssValidator', () => {
  test('accepts a plain object expression', () => {
    expect(jssValidator('{ root: { color: "red" } }', { key: 'jss' })).toEqual({
      errors: [],
      valid: true,
    });
  });

  test('accepts an empty string by defaulting to an empty object', () => {
    expect(jssValidator('', { key: 'jss' })).toEqual({
      errors: [],
      valid: true,
    });
  });

  test('accepts whitespace-only source by defaulting to an empty object', () => {
    expect(jssValidator('   \n  ', { key: 'jss' })).toEqual({
      errors: [],
      valid: true,
    });
  });

  test('rejects a non-string value with a fixed message', () => {
    expect(jssValidator(null, { key: 'jss' })).toEqual({
      errors: [{ message: 'Expected a JSS source string' }],
      valid: false,
    });
  });

  test('rejects a plain (non-factory) expression with a syntax error', () => {
    const result = jssValidator('{ root: }', { key: 'jss' });

    expect(result.valid).toBe(false);
    expect(result.errors[0].line).toBe(1);
    expect(result.errors[0].column).toBeGreaterThan(0);
  });

  test('accepts a (B)-factory function expression', () => {
    const result = jssValidator('(B) => ({ root: { color: "blue" } })', {
      key: 'jss',
    });

    expect(result).toEqual({ errors: [], valid: true });
  });

  test('accepts a (B)-factory expression that uses JSX-like syntax without throwing', () => {
    const result = jssValidator(
      '(B) => ({ root: { "&:hover": { color: theme.color } } })',
      { key: 'jss' },
    );

    expect(result.valid).toBe(true);
  });

  test('rejects a malformed plain expression at the raw babel column (no wrapper offset)', () => {
    const result = jssValidator('{ x: }', { key: 'jss' });

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toEqual({
      column: 6,
      line: 1,
      message: expect.any(String),
    });
  });

  test('rejects a malformed (B)-factory expression at the column of the wrapped, not raw, source', () => {
    const result = jssValidator('(B) => ({ x: })', { key: 'jss' });

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toEqual({
      column: 14,
      line: 1,
      message: expect.any(String),
    });
  });
});
