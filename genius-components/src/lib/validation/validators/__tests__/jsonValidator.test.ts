import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { jsonValidator } from '../jsonValidator';

const withSyntaxError = (message: string): void => {
  spyOn(JSON, 'parse').mockImplementationOnce(() => {
    throw new SyntaxError(message);
  });
};

describe('jsonValidator', () => {
  afterEach(() => {
    mock.restore();
  });

  test('accepts a valid JSON string', () => {
    expect(jsonValidator('{"a":1}', { key: 'params' })).toEqual({
      errors: [],
      valid: true,
    });
  });

  test('accepts an empty array literal', () => {
    expect(jsonValidator('[]', { key: 'params' })).toEqual({
      errors: [],
      valid: true,
    });
  });

  test('rejects a non-string value with a fixed message', () => {
    expect(jsonValidator(42, { key: 'params' })).toEqual({
      errors: [{ message: 'Expected a JSON string' }],
      valid: false,
    });
  });

  test('rejects malformed JSON and surfaces the parser error message', () => {
    const result = jsonValidator('{"a":}', { key: 'params' });

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].message.length).toBeGreaterThan(0);
  });

  test('documented environment gap: line/column stay undefined under a JavaScriptCore JSON.parse error message', () => {
    const result = jsonValidator('{\n  "a":\n}', { key: 'params' });

    expect(result.valid).toBe(false);
    expect(result.errors[0].line).toBeUndefined();
    expect(result.errors[0].column).toBeUndefined();
  });

  test('rejects an empty string as malformed JSON', () => {
    const result = jsonValidator('', { key: 'params' });

    expect(result.valid).toBe(false);
  });

  test('extracts line/column from a V8-style "position N" message', () => {
    const source = '{\n  "a":\n}';
    withSyntaxError('Unexpected token } in JSON at position 9');

    const result = jsonValidator(source, { key: 'params' });

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toEqual({
      message: 'Unexpected token } in JSON at position 9',
      line: 3,
      column: 1,
    });
  });

  test('extracts line/column from a SpiderMonkey-style "line N column M" message', () => {
    withSyntaxError(
      'JSON.parse: unexpected character at line 4 column 7 of the JSON data',
    );

    const result = jsonValidator('{}', { key: 'params' });

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toEqual({
      message:
        'JSON.parse: unexpected character at line 4 column 7 of the JSON data',
      line: 4,
      column: 7,
    });
  });

  test('keeps line/column undefined for a message matching neither engine format', () => {
    withSyntaxError('JSON Parse error: Unexpected token }');

    const result = jsonValidator('{}', { key: 'params' });

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toEqual({
      message: 'JSON Parse error: Unexpected token }',
      line: undefined,
      column: undefined,
    });
  });
});
