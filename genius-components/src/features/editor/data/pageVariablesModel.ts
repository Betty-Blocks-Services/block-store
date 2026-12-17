import type { PageVariable } from '@/shared';

const KNOWN_KINDS = ['BOOLEAN', 'STRING', 'NUMBER'];

export const getKindOptions = (currentKind: string): string[] =>
  KNOWN_KINDS.includes(currentKind)
    ? KNOWN_KINDS
    : [...KNOWN_KINDS, currentKind];

export const nextVariableKey = (existingKeys: string[]): string => {
  const keys = new Set(existingKeys);
  let suffix = keys.size + 1;

  while (keys.has(`pageVariable${suffix}`)) {
    suffix += 1;
  }

  return `pageVariable${suffix}`;
};

export const renameKey = (
  record: Record<string, PageVariable>,
  from: string,
  to: string,
): Record<string, PageVariable> | null => {
  if (!to || to === from) return null;
  if (Object.prototype.hasOwnProperty.call(record, to)) return null;

  return Object.fromEntries(
    Object.entries(record).map(([entryKey, entryValue]) => [
      entryKey === from ? to : entryKey,
      entryValue,
    ]),
  );
};
