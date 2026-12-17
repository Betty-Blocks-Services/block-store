import { describe, expect, test } from 'bun:test';

import type { Widget } from '@/shared';
import {
  normalizeReadonlyWidget,
  type ReadonlyWidgetInput,
} from '../normalize';

const baseWidget: Omit<
  Widget,
  'params' | 'triggers' | 'optionsCategories' | 'dependencies'
> = {
  category: 'General',
  description: 'A test widget',
  jss: '',
  jsx: '',
  metadata: '{}',
  name: 'TestWidget',
  pagevariables: '[]',
  type: 'widget',
};

const readonlyWidget = (
  fields: Pick<
    ReadonlyWidgetInput,
    'dependencies' | 'optionsCategories' | 'params' | 'triggers'
  >,
): ReadonlyWidgetInput => ({
  ...baseWidget,
  ...fields,
});

describe('normalizeReadonlyWidget: string fields pass through unchanged', () => {
  test('an already-stringified field is not re-encoded', () => {
    const widget = readonlyWidget({
      dependencies: '[]',
      optionsCategories: '[]',
      params: '[{"name":"foo"}]',
      triggers: '[]',
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.params).toBe('[{"name":"foo"}]');
  });

  test('an empty string field is preserved as an empty string', () => {
    const widget = readonlyWidget({
      dependencies: '',
      optionsCategories: '[]',
      params: '[]',
      triggers: '[]',
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.dependencies).toBe('');
  });
});

describe('normalizeReadonlyWidget: non-string fields are pretty-printed', () => {
  test('an array field is stringified with two-space indentation', () => {
    const widget = readonlyWidget({
      dependencies: '[]',
      optionsCategories: '[]',
      params: [{ name: 'foo', type: 'string' }],
      triggers: '[]',
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.params).toBe(
      '[\n  {\n    "name": "foo",\n    "type": "string"\n  }\n]',
    );
  });

  test('an object field is stringified with two-space indentation', () => {
    const widget = readonlyWidget({
      dependencies: '[]',
      optionsCategories: { label: 'General', members: ['foo'] },
      params: '[]',
      triggers: '[]',
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.optionsCategories).toBe(
      '{\n  "label": "General",\n  "members": [\n    "foo"\n  ]\n}',
    );
  });

  test('null stringifies to the literal "null"', () => {
    const widget = readonlyWidget({
      dependencies: '[]',
      optionsCategories: '[]',
      params: '[]',
      triggers: null,
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.triggers).toBe('null');
  });

  test('a number field is stringified to its literal representation', () => {
    const widget = readonlyWidget({
      dependencies: 42,
      optionsCategories: '[]',
      params: '[]',
      triggers: '[]',
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.dependencies).toBe('42');
  });

  test('an empty array stringifies to "[]"', () => {
    const widget = readonlyWidget({
      dependencies: [],
      optionsCategories: '[]',
      params: '[]',
      triggers: '[]',
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.dependencies).toBe('[]');
  });

  test('undefined stringifies to undefined, since JSON.stringify(undefined) is undefined', () => {
    const widget = readonlyWidget({
      dependencies: '[]',
      optionsCategories: '[]',
      params: '[]',
      triggers: undefined,
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.triggers).toBeUndefined();
  });
});

describe('normalizeReadonlyWidget: unaffected fields are preserved', () => {
  test('fields outside the stringified set are copied over untouched', () => {
    const widget = readonlyWidget({
      dependencies: '[]',
      optionsCategories: '[]',
      params: '[]',
      triggers: '[]',
    });

    const normalized = normalizeReadonlyWidget(widget);

    expect(normalized.name).toBe('TestWidget');
    expect(normalized.category).toBe('General');
    expect(normalized.type).toBe('widget');
  });
});
