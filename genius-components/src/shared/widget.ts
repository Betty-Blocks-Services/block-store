export type WidgetType = 'widget' | 'component';

export interface WidgetParam {
  configuration?: unknown;
  default?: unknown;
  description?: string;
  key?: string;
  label?: string;
  labels?: string[];
  name: string;
  type: string;
  value?: unknown;
  values?: string[];
}

export interface WidgetMetadata {
  allowedTypes: string[];
  type: string;
}

export interface WidgetOptionsCategory {
  expanded?: boolean;
  label: string;
  members: string[];
}

export interface PageVariable {
  default?: unknown;
  kind: string;
  name: string;
}

export const STRINGIFIED_WIDGET_FIELDS = [
  'params',
  'triggers',
  'optionsCategories',
  'dependencies',
] as const;

export type StringifiedWidgetField = (typeof STRINGIFIED_WIDGET_FIELDS)[number];

export interface Widget {
  category: string;
  dependencies: string;
  description: string;
  displayName?: string;
  example?: string;
  icon?: string;
  instructions?: string;
  jss: string;
  jsx: string;
  jsxPath?: string;
  metadata: string;
  name: string;
  optionsCategories: string;
  pagevariables: string;
  params: string;
  prefab?: string;
  purpose?: string;
  tags?: string;
  triggers: string;
  type: WidgetType;
}
