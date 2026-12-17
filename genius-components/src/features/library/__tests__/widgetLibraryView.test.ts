import { describe, expect, test } from 'bun:test';

import type { Widget } from '@/shared';
import {
  capitalize,
  groupByCategory,
  groupWidgets,
  matchesSearch,
} from '../widgetLibraryView';

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Button',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

describe('groupByCategory', () => {
  test('groups widgets by their category', () => {
    const button = buildWidget({ category: 'Inputs', name: 'Button' });
    const table = buildWidget({ category: 'Data', name: 'Table' });

    expect(groupByCategory([button, table])).toEqual({
      Data: [table],
      Inputs: [button],
    });
  });

  test('falls back to "Other" for an empty category', () => {
    const widget = buildWidget({ category: '', name: 'Mystery' });

    expect(groupByCategory([widget])).toEqual({ Other: [widget] });
  });

  test('preserves insertion order within a group', () => {
    const zebra = buildWidget({ category: 'Layout', name: 'Zebra' });
    const alpha = buildWidget({ category: 'Layout', name: 'Alpha' });

    expect(groupByCategory([zebra, alpha])).toEqual({
      Layout: [zebra, alpha],
    });
  });
});

describe('matchesSearch', () => {
  test('matches any non-empty query when trimmed to empty', () => {
    expect(matchesSearch(buildWidget(), '   ')).toBe(true);
  });

  test('matches on name', () => {
    expect(matchesSearch(buildWidget({ name: 'Button' }), 'butt')).toBe(true);
  });

  test('matches on displayName', () => {
    const widget = buildWidget({ displayName: 'Primary Button' });
    expect(matchesSearch(widget, 'primary')).toBe(true);
  });

  test('matches on description', () => {
    const widget = buildWidget({ description: 'A clickable button' });
    expect(matchesSearch(widget, 'clickable')).toBe(true);
  });

  test('is case-insensitive', () => {
    expect(matchesSearch(buildWidget({ name: 'Button' }), 'BUTTON')).toBe(true);
  });

  test('returns false when nothing matches', () => {
    expect(matchesSearch(buildWidget({ name: 'Button' }), 'table')).toBe(false);
  });

  test('skips missing displayName/description without throwing', () => {
    const widget = buildWidget({
      description: '',
      displayName: undefined,
      name: 'Button',
    });

    expect(matchesSearch(widget, 'button')).toBe(true);
  });
});

describe('capitalize', () => {
  test('uppercases the first character only', () => {
    expect(capitalize('button')).toBe('Button');
  });

  test('leaves an already-capitalized string unchanged', () => {
    expect(capitalize('Button')).toBe('Button');
  });

  test('handles an empty string', () => {
    expect(capitalize('')).toBe('');
  });
});

describe('groupWidgets', () => {
  test('filters by type, filters by search query, groups, and sorts categories', () => {
    const button = buildWidget({
      category: 'Layout',
      name: 'Zebra',
      type: 'component',
    });
    const alpha = buildWidget({
      category: 'Layout',
      name: 'Alpha',
      type: 'component',
    });
    const page = buildWidget({
      category: 'Inputs',
      name: 'HomePage',
      type: 'widget',
    });

    const result = groupWidgets([button, alpha, page], {
      searchQuery: '',
      typeFilter: '',
    });

    expect(result).toEqual([
      ['Inputs', [page]],
      ['Layout', [button, alpha]],
    ]);
  });

  test('an empty typeFilter includes every type', () => {
    const widget = buildWidget({ name: 'HomePage', type: 'widget' });

    expect(groupWidgets([widget], { searchQuery: '', typeFilter: '' })).toEqual(
      [['General', [widget]]],
    );
  });

  test('a set typeFilter excludes non-matching widgets', () => {
    const button = buildWidget({ name: 'Button', type: 'component' });
    const page = buildWidget({ name: 'HomePage', type: 'widget' });

    expect(
      groupWidgets([button, page], { searchQuery: '', typeFilter: 'widget' }),
    ).toEqual([['General', [page]]]);
  });

  test('combines the type filter and the search query', () => {
    const button = buildWidget({ name: 'Button', type: 'component' });
    const table = buildWidget({ name: 'Table', type: 'component' });
    const page = buildWidget({ name: 'HomePage', type: 'widget' });

    expect(
      groupWidgets([button, table, page], {
        searchQuery: 'table',
        typeFilter: 'component',
      }),
    ).toEqual([['General', [table]]]);
  });
});
