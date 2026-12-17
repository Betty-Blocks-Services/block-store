import { describe, expect, test } from 'bun:test';

import { registerValidator, validate } from '../registry';
import type { Validator } from '../types';

describe('validate', () => {
  test('returns valid with no errors when no validator is registered for the key', () => {
    expect(validate('unregisteredTestKey', 'anything')).toEqual({
      valid: true,
      errors: [],
    });
  });
});

describe('registerValidator', () => {
  test('runs every validator registered under the same key', () => {
    const first: Validator = () => ({
      valid: false,
      errors: [{ message: 'first' }],
    });
    const second: Validator = () => ({
      valid: false,
      errors: [{ message: 'second' }],
    });

    registerValidator('multiValidatorTestKey', first);
    registerValidator('multiValidatorTestKey', second);

    expect(validate('multiValidatorTestKey', 'anything')).toEqual({
      valid: false,
      errors: [{ message: 'first' }, { message: 'second' }],
    });
  });
});
