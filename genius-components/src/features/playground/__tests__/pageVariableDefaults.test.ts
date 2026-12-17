import { describe, expect, test } from 'bun:test';

import type { Widget } from '@/shared';
import { resolvePageVariableDefaults } from '../pageVariableDefaults';

const makeWidget = (pagevariables: string): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '',
  jsx: '',
  metadata: '{}',
  name: 'TestWidget',
  optionsCategories: '[]',
  pagevariables,
  params: '[]',
  triggers: '[]',
  type: 'widget',
});

describe('resolvePageVariableDefaults', () => {
  test('returns an empty object when the draft is null', () => {
    expect(resolvePageVariableDefaults(null)).toEqual({});
  });

  test('returns an empty object when pagevariables is empty', () => {
    expect(resolvePageVariableDefaults(makeWidget(''))).toEqual({});
    expect(resolvePageVariableDefaults(makeWidget('{}'))).toEqual({});
  });

  test('returns an empty object when pagevariables is malformed JSON', () => {
    expect(resolvePageVariableDefaults(makeWidget('not json'))).toEqual({});
  });

  test('returns an empty object when pagevariables is a JSON array', () => {
    expect(resolvePageVariableDefaults(makeWidget('[]'))).toEqual({});
  });

  test('maps each page variable to its default value', () => {
    const widget = makeWidget(
      JSON.stringify({
        count: { default: 0, kind: 'NUMBER', name: 'count' },
        isEnabled: { default: true, kind: 'BOOLEAN', name: 'isEnabled' },
      }),
    );

    expect(resolvePageVariableDefaults(widget)).toEqual({
      count: 0,
      isEnabled: true,
    });
  });

  test('resolves to undefined for a page variable with no default', () => {
    const widget = makeWidget(
      JSON.stringify({ label: { kind: 'STRING', name: 'label' } }),
    );

    expect(resolvePageVariableDefaults(widget)).toEqual({ label: undefined });
  });
});
