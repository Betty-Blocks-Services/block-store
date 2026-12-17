import type { Widget } from '@/shared';

export const serializeField = (value: unknown): string =>
  JSON.stringify(value, null, 2);

export const parseField = <Value>(field: string): Value => JSON.parse(field);

interface WidgetFieldOverrides {
  optionsCategories?: unknown;
  params?: unknown;
}

export const makeWidget = ({
  optionsCategories = [],
  params = [],
}: WidgetFieldOverrides = {}): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '',
  jsx: '',
  metadata: '{}',
  name: 'Test',
  optionsCategories: serializeField(optionsCategories),
  pagevariables: '{}',
  params: serializeField(params),
  triggers: '[]',
  type: 'component',
});

export const setParams = (widget: Widget, params: unknown): Widget => ({
  ...widget,
  params: serializeField(params),
});

export const setCategories = (
  widget: Widget,
  optionsCategories: unknown,
): Widget => ({
  ...widget,
  optionsCategories: serializeField(optionsCategories),
});
