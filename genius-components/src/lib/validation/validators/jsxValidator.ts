import type { Validator } from '../types';

interface BabelSyntaxError extends Error {
  loc?: { column: number; line: number };
}

const isBabelSyntaxError = (error: unknown): error is BabelSyntaxError =>
  error instanceof Error;

export const jsxValidator: Validator = (value) => {
  if (typeof value !== 'string') {
    return {
      valid: false,
      errors: [{ message: 'Expected a JSX string' }],
    };
  }

  if (typeof window === 'undefined' || !window.Babel) {
    return { valid: true, errors: [] };
  }

  try {
    window.Babel.transform(value, {
      presets: [['react', { runtime: 'classic' }]],
    });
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
          column: error.loc ? error.loc.column + 1 : undefined,
        },
      ],
    };
  }
};
