import type { CSSProperties } from 'react';

export const isPlainRecord = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const flattenTheme = (
  obj: Record<string, unknown>,
  prefix: string,
  parentKey = '',
): CSSProperties => {
  const result: CSSProperties = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = parentKey ? `${parentKey}-${key}` : key;

    if (isPlainRecord(value)) {
      if (key.startsWith('@') || key.startsWith('&') || key.startsWith(':')) {
        continue;
      }
      Object.assign(result, flattenTheme(value, prefix, newKey));
    } else {
      Object.assign(result, { [`${prefix}${newKey}`]: value });
    }
  }

  return result;
};
