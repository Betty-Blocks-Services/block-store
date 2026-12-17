import type { Interaction } from '@/shared';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const definedKeys = (value: Record<string, unknown>): string[] =>
  Object.keys(value).filter((key) => value[key] !== undefined);

export const isDeepEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;

  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length &&
      a.every((value, index) => isDeepEqual(value, b[index]))
    );
  }

  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = definedKeys(a);
    const keysB = definedKeys(b);

    return (
      keysA.length === keysB.length &&
      keysA.every((key) => isDeepEqual(a[key], b[key]))
    );
  }

  return false;
};

export const isInteractionDirty = (
  draft: Interaction | null,
  pristine: Interaction | null,
): boolean => {
  if (!draft || !pristine) return false;

  return !isDeepEqual(draft, pristine);
};
