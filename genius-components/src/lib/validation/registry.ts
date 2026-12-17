import type { Widget } from '../../shared/widget';
import type { ValidationResult, Validator } from './types';

const registry = new Map<string, Validator[]>();

export const registerValidator = (key: string, validator: Validator): void => {
  const existing = registry.get(key) ?? [];
  registry.set(key, [...existing, validator]);
};

export const validate = (
  key: string,
  value: unknown,
  context: { widget?: Widget } = {},
): ValidationResult => {
  const validators = registry.get(key) ?? [];

  if (validators.length === 0) {
    return { valid: true, errors: [] };
  }

  const errors = validators.flatMap(
    (validator) => validator(value, { key, widget: context.widget }).errors,
  );

  return { valid: errors.length === 0, errors };
};
