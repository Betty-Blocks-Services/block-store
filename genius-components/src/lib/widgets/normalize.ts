import type { StringifiedWidgetField, Widget } from '../../shared/widget';

export type ReadonlyWidgetInput = Omit<Widget, StringifiedWidgetField> &
  Record<StringifiedWidgetField, unknown>;

const stringifyField = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value, null, 2);

export const normalizeReadonlyWidget = (
  widget: ReadonlyWidgetInput,
): Widget => ({
  ...widget,
  params: stringifyField(widget.params),
  triggers: stringifyField(widget.triggers),
  optionsCategories: stringifyField(widget.optionsCategories),
  dependencies: stringifyField(widget.dependencies),
});
