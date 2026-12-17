import type { Widget, WidgetType } from '@/shared';

export type WidgetTypeFilter = WidgetType | '';

export interface GroupWidgetsOptions {
  searchQuery: string;
  typeFilter: WidgetTypeFilter;
}

export const groupByCategory = (widgets: Widget[]): Record<string, Widget[]> =>
  widgets.reduce<Record<string, Widget[]>>((groups, widget) => {
    const category = widget.category || 'Other';
    groups[category] = [...(groups[category] ?? []), widget];
    return groups;
  }, {});

export const matchesSearch = (widget: Widget, query: string): boolean => {
  const term = query.trim().toLowerCase();

  if (!term) return true;

  return [widget.name, widget.displayName, widget.description]
    .filter((value): value is string => Boolean(value))
    .some((value) => value.toLowerCase().includes(term));
};

export const capitalize = (value: string): string =>
  value.replace(/^./, (character) => character.toUpperCase());

export const groupWidgets = (
  widgets: Widget[],
  { searchQuery, typeFilter }: GroupWidgetsOptions,
): [string, Widget[]][] => {
  const filtered = widgets
    .filter((widget) => !typeFilter || widget.type === typeFilter)
    .filter((widget) => matchesSearch(widget, searchQuery));

  return Object.entries(groupByCategory(filtered)).sort(([a], [b]) =>
    a.localeCompare(b),
  );
};
