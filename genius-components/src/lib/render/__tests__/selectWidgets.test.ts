import { describe, expect, test } from 'bun:test';

import { expectConsoleError } from '../../../../scripts/test-preload';
import type { Widget } from '../../../shared/widget';
import {
  collectDependencySpecs,
  matchWidgets,
  selectUsedWidgets,
} from '../selectWidgets';

const makeWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div></div>',
  metadata: '{}',
  name: 'Test',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

describe('matchWidgets', () => {
  test('returns an empty list when the jsx references no components', () => {
    expect(matchWidgets('<div>plain</div>', [])).toEqual([]);
  });

  test('collects a directly referenced widget name', () => {
    const button = makeWidget({ name: 'Button' });

    expect(matchWidgets('<Button />', [button])).toEqual(['Button']);
  });

  test('recurses into a referenced widget to collect its own dependencies', () => {
    const icon = makeWidget({ name: 'Icon', jsx: '<span></span>' });
    const button = makeWidget({ name: 'Button', jsx: '<Icon />' });

    expect(matchWidgets('<Button />', [button, icon])).toEqual([
      'Button',
      'Icon',
    ]);
  });

  test('ignores a referenced name with no matching widget', () => {
    expect(matchWidgets('<Missing />', [])).toEqual([]);
  });

  test('does not revisit an already matched widget', () => {
    const alpha = makeWidget({ name: 'Alpha', jsx: '<Beta />' });
    const beta = makeWidget({ name: 'Beta', jsx: '<Alpha />' });

    expect(matchWidgets('<Alpha /><Beta />', [alpha, beta])).toEqual([
      'Alpha',
      'Beta',
      'Beta',
    ]);
  });
});

describe('selectUsedWidgets', () => {
  test('returns an empty array for an empty example', () => {
    expect(selectUsedWidgets('', [makeWidget({ name: 'Button' })])).toEqual([]);
  });

  test('filters widgets down to only the ones referenced by the example', () => {
    const button = makeWidget({ name: 'Button' });
    const card = makeWidget({ name: 'Card' });

    expect(selectUsedWidgets('<Button />', [button, card])).toEqual([button]);
  });

  test('excludes widgets with an empty name', () => {
    const nameless = makeWidget({ name: '' });

    expect(selectUsedWidgets('<Nameless />', [nameless])).toEqual([]);
  });

  test('logs and returns an empty selection when matching throws', () => {
    const parent = makeWidget({ name: 'Parent', jsx: '<Child />' });
    const child = makeWidget({ name: 'Child' });
    Object.assign(child, { jsx: null });
    expectConsoleError('Failed to extract widget names:');

    expect(selectUsedWidgets('<Parent />', [parent, child])).toEqual([]);
  });
});

describe('collectDependencySpecs', () => {
  test('returns an empty array when no widgets carry dependencies', () => {
    expect(collectDependencySpecs([makeWidget()])).toEqual([]);
  });

  test('parses a stringified dependencies field', () => {
    const spec = { label: 'lodash', package: 'lodash' };
    const widget = makeWidget({ dependencies: JSON.stringify([spec]) });

    expect(collectDependencySpecs([widget])).toEqual([spec]);
  });

  test('dedupes structurally identical specs across widgets', () => {
    const spec = { label: 'lodash', package: 'lodash' };
    const first = makeWidget({
      name: 'First',
      dependencies: JSON.stringify([spec]),
    });
    const second = makeWidget({
      name: 'Second',
      dependencies: JSON.stringify([spec]),
    });

    expect(collectDependencySpecs([first, second])).toEqual([spec]);
  });

  test('keeps structurally distinct specs', () => {
    const specA = { label: 'lodash', package: 'lodash' };
    const specB = { label: 'dayjs', package: 'dayjs' };
    const widget = makeWidget({
      dependencies: JSON.stringify([specA, specB]),
    });

    expect(collectDependencySpecs([widget])).toEqual([specA, specB]);
  });

  test('treats an invalid dependencies string as no dependencies', () => {
    const widget = makeWidget({ dependencies: '{not valid json' });

    expect(collectDependencySpecs([widget])).toEqual([]);
  });

  test('falls back to a non-string dependencies value as-is', () => {
    const spec = { label: 'lodash', package: 'lodash' };
    const widget = makeWidget();
    Object.assign(widget, { dependencies: [spec] });

    expect(collectDependencySpecs([widget])).toEqual([spec]);
  });

  test('treats a missing non-string dependencies value as no dependencies', () => {
    const widget = makeWidget();
    Object.assign(widget, { dependencies: undefined });

    expect(collectDependencySpecs([widget])).toEqual([]);
  });
});
