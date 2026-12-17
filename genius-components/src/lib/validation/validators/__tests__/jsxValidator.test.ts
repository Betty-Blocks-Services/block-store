import { afterEach, describe, expect, test } from 'bun:test';

import { jsxValidator } from '../jsxValidator';

afterEach(() => {
  Reflect.deleteProperty(window, 'Babel');
});

describe('jsxValidator', () => {
  test('rejects a non-string value with a fixed message', () => {
    expect(jsxValidator(null, { key: 'jsx' })).toEqual({
      valid: false,
      errors: [{ message: 'Expected a JSX string' }],
    });
  });

  test('passes through valid when window.Babel is unavailable', () => {
    expect(jsxValidator('<Foo>', { key: 'jsx' })).toEqual({
      valid: true,
      errors: [],
    });
  });

  test('accepts a string when window.Babel.transform succeeds', () => {
    window.Babel = { transform: (code) => ({ code }) };

    expect(jsxValidator('<Foo></Foo>', { key: 'jsx' })).toEqual({
      valid: true,
      errors: [],
    });
  });

  test('rejects with line/column when window.Babel throws a located syntax error', () => {
    window.Babel = {
      transform: () => {
        const error: Error & { loc?: { column: number; line: number } } =
          new Error('Unexpected token');
        error.loc = { column: 4, line: 2 };
        throw error;
      },
    };

    expect(jsxValidator('<Foo', { key: 'jsx' })).toEqual({
      valid: false,
      errors: [{ message: 'Unexpected token', line: 2, column: 5 }],
    });
  });

  test('rejects without line/column when window.Babel throws an unlocated error', () => {
    window.Babel = {
      transform: () => {
        throw new Error('Something went wrong');
      },
    };

    expect(jsxValidator('<Foo', { key: 'jsx' })).toEqual({
      valid: false,
      errors: [
        { message: 'Something went wrong', line: undefined, column: undefined },
      ],
    });
  });

  test('rejects with a stringified message when window.Babel throws a non-Error value', () => {
    window.Babel = {
      transform: () => {
        throw 'not an Error instance';
      },
    };

    expect(jsxValidator('<Foo', { key: 'jsx' })).toEqual({
      valid: false,
      errors: [{ message: 'not an Error instance' }],
    });
  });
});
