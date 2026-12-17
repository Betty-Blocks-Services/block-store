import './defaults';

export { registerValidator, validate } from './registry';
export type {
  ValidationContext,
  ValidationError,
  ValidationResult,
  Validator,
} from './types';
export { jsonValidator } from './validators/jsonValidator';
export { jssValidator } from './validators/jssValidator';
export { jsxValidator } from './validators/jsxValidator';
