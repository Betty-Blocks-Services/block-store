import type { Widget } from '../../shared/widget';

export interface ValidationError {
  column?: number;
  line?: number;
  message: string;
}

export interface ValidationResult {
  errors: ValidationError[];
  valid: boolean;
}

export interface ValidationContext {
  key: string;
  widget?: Widget;
}

export type Validator = (
  value: unknown,
  ctx: ValidationContext,
) => ValidationResult;
