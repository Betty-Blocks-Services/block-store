import type { WidgetParam } from '@/shared';

export type ControlKind =
  | 'boolean'
  | 'navigation'
  | 'number'
  | 'select'
  | 'text';

export const CONTROL_GROUP_CLASSNAME = 'flex flex-col gap-2 text-base';

export const CONTROL_LABEL_CLASSNAME = 'font-medium text-text-secondary';

export const CONTROL_FIELD_CLASSNAME =
  'rounded-sm border border-border bg-surface px-4 py-3 text-base text-text';

const BOOLEAN_TYPES = new Set(['boolean', 'toggle']);
const NUMBER_TYPES = new Set(['number', 'decimal']);

export const resolveControlKind = (option: WidgetParam): ControlKind => {
  if (option.type === 'navigation') return 'navigation';
  if (option.values && option.values.length > 0) return 'select';
  if (BOOLEAN_TYPES.has(option.type)) return 'boolean';
  if (NUMBER_TYPES.has(option.type)) return 'number';
  return 'text';
};

export const toDisplayString = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (value == null) return '';
  return JSON.stringify(value);
};

export const resolveAuthoredValue = (option: WidgetParam): unknown => {
  const raw = option.value;

  if (typeof raw !== 'string') return raw;

  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};
