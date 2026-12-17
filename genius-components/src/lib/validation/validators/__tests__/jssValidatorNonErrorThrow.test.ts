import { describe, expect, mock, test } from 'bun:test';

import * as babelParser from '@babel/parser';

import { jssValidator } from '../jssValidator';

const REAL_BABEL_PARSER_SNAPSHOT = { ...babelParser };

describe('jssValidator', () => {
  test('wraps a non-Error thrown by the parser in a fixed-shape error', () => {
    mock.module('@babel/parser', () => ({
      parseExpression: (): never => {
        throw 'not-an-error';
      },
    }));

    try {
      expect(
        jssValidator('{ root: { color: "red" } }', { key: 'jss' }),
      ).toEqual({
        valid: false,
        errors: [{ message: 'not-an-error' }],
      });
    } finally {
      mock.module('@babel/parser', () => REAL_BABEL_PARSER_SNAPSHOT);
    }
  });
});
