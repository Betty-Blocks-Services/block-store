import { positionToLineColumn, type LineColumn } from '../positionToLineColumn';
import type { Validator, ValidationError } from '../types';

const V8_POSITION_PATTERN = /position (\d+)/;
const SPIDERMONKEY_LOCATION_PATTERN = /line (\d+) column (\d+)/;

const extractLocation = (
  message: string,
  source: string,
): LineColumn | undefined => {
  const spiderMonkeyMatch = message.match(SPIDERMONKEY_LOCATION_PATTERN);
  if (spiderMonkeyMatch) {
    return {
      column: parseInt(spiderMonkeyMatch[2], 10),
      line: parseInt(spiderMonkeyMatch[1], 10),
    };
  }

  const v8Match = message.match(V8_POSITION_PATTERN);
  if (v8Match) {
    return positionToLineColumn(source, parseInt(v8Match[1], 10));
  }

  return undefined;
};

export const jsonValidator: Validator = (value) => {
  if (typeof value !== 'string') {
    return {
      valid: false,
      errors: [{ message: 'Expected a JSON string' }],
    };
  }

  try {
    JSON.parse(value);
    return { valid: true, errors: [] };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const location = extractLocation(message, value);
    const validationError: ValidationError = {
      message,
      line: location?.line,
      column: location?.column,
    };
    return { valid: false, errors: [validationError] };
  }
};
