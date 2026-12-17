import type { DependencySpec } from '../dependencies';
import type { Widget } from '../../shared/widget';

export const matchWidgets = (
  jsx: string,
  widgets: Widget[],
  matched: string[] = [],
): string[] => {
  const components = [...jsx.matchAll(/<([A-Z]\w+)/g)].map(([, name]) => name);
  const found = components.filter((name) => !matched.includes(name));

  if (found.length) {
    return widgets.reduce((acc, widget) => {
      if (found.includes(widget.name)) {
        return matchWidgets(widget.jsx, widgets, [...acc, widget.name]);
      }
      return acc;
    }, matched);
  }

  return matched;
};

export const selectUsedWidgets = (
  example: string,
  widgets: Widget[],
): Widget[] => {
  if (!example || typeof example !== 'string') {
    return [];
  }

  let usedWidgets: string[] = [];
  try {
    usedWidgets = matchWidgets(example, widgets);
  } catch (error) {
    console.error('Failed to extract widget names:', error);
    usedWidgets = [];
  }

  return widgets.filter(({ name }) => name && usedWidgets.includes(name));
};

const parseWidgetDependencies = (widget: Widget): DependencySpec[] => {
  try {
    return typeof widget.dependencies === 'string'
      ? JSON.parse(widget.dependencies)
      : (widget.dependencies ?? []);
  } catch {
    return [];
  }
};

export const collectDependencySpecs = (widgets: Widget[]): DependencySpec[] => {
  const seen = new Set<string>();

  return widgets
    .flatMap(parseWidgetDependencies)
    .reduce<DependencySpec[]>((specs, spec) => {
      const key = JSON.stringify(spec);
      if (seen.has(key)) {
        return specs;
      }
      seen.add(key);
      return [...specs, spec];
    }, []);
};
