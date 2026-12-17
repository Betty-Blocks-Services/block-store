import { parseExpression } from '@babel/parser';

import type { Validator } from '../types';

interface BabelSyntaxError extends Error {
  loc?: { column: number; line: number };
}

const isBabelSyntaxError = (error: unknown): error is BabelSyntaxError =>
  error instanceof Error;

export const jssValidator: Validator = (value) => {
  if (typeof value !== 'string') {
    return {
      valid: false,
      errors: [{ message: 'Expected a JSS source string' }],
    };
  }

  const source = value;
  const isFactory = source.startsWith('(B)');
  const expression = isFactory
    ? `(${source})(B)(theme)`
    : source.trim() || '{}';

  try {
    parseExpression(expression, { plugins: ['jsx'] });
    return { valid: true, errors: [] };
  } catch (error) {
    if (!isBabelSyntaxError(error)) {
      return { valid: false, errors: [{ message: String(error) }] };
    }
    return {
      valid: false,
      errors: [
        {
          message: error.message,
          line: error.loc?.line,
          column: error.loc
            ? Math.max(
                1,
                error.loc.column +
                  1 -
                  (isFactory && error.loc.line === 1 ? 1 : 0),
              )
            : undefined,
        },
      ],
    };
  }
};
