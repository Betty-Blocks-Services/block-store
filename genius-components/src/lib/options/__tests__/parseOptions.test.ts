import { describe, expect, test } from 'bun:test';

import type { Widget } from '@/shared';
import {
  groupOptions,
  parseOptions,
  type ParsedOptions,
} from '../parseOptions';

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '',
  metadata: '{}',
  name: 'MyWidget',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'widget',
  ...overrides,
});

describe('parseOptions', () => {
  test('parses valid params and optionsCategories', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([
        { label: 'Layout', members: ['size'] },
      ]),
      params: JSON.stringify([{ name: 'size', type: 'string' }]),
    });

    expect(parseOptions(widget)).toEqual({
      categories: [{ label: 'Layout', members: ['size'] }],
      options: [{ name: 'size', type: 'string' }],
    });
  });

  test('defaults to empty arrays when fields are empty strings', () => {
    const widget = buildWidget({ optionsCategories: '', params: '' });

    expect(parseOptions(widget)).toEqual({ categories: [], options: [] });
  });

  test('returns null when params is malformed JSON', () => {
    const widget = buildWidget({ params: '{not json' });

    expect(parseOptions(widget)).toBeNull();
  });

  test('returns null when optionsCategories is malformed JSON', () => {
    const widget = buildWidget({ optionsCategories: '{not json' });

    expect(parseOptions(widget)).toBeNull();
  });
});

describe('groupOptions', () => {
  test('groups options under their named categories in category order', () => {
    const parsed: ParsedOptions = {
      categories: [
        { label: 'Layout', members: ['width', 'height'] },
        { label: 'Behavior', expanded: true, members: ['onClick'] },
      ],
      options: [
        { name: 'width', type: 'string' },
        { name: 'height', type: 'string' },
        { name: 'onClick', type: 'action' },
      ],
    };

    expect(groupOptions(parsed)).toEqual([
      {
        expanded: undefined,
        label: 'Layout',
        options: [
          { name: 'width', type: 'string' },
          { name: 'height', type: 'string' },
        ],
      },
      {
        expanded: true,
        label: 'Behavior',
        options: [{ name: 'onClick', type: 'action' }],
      },
    ]);
  });

  test('appends an Ungrouped group for options not referenced by any category', () => {
    const parsed: ParsedOptions = {
      categories: [{ label: 'Layout', members: ['width'] }],
      options: [
        { name: 'width', type: 'string' },
        { name: 'orphan', type: 'string' },
      ],
    };

    const groups = groupOptions(parsed);

    expect(groups).toHaveLength(2);
    expect(groups[1]).toEqual({
      label: 'Ungrouped',
      options: [{ name: 'orphan', type: 'string' }],
    });
  });

  test('omits the Ungrouped group entirely when every option is categorized', () => {
    const parsed: ParsedOptions = {
      categories: [{ label: 'Layout', members: ['width'] }],
      options: [{ name: 'width', type: 'string' }],
    };

    expect(groupOptions(parsed).map((group) => group.label)).toEqual([
      'Layout',
    ]);
  });

  test('silently drops category members that reference a nonexistent option', () => {
    const parsed: ParsedOptions = {
      categories: [{ label: 'Layout', members: ['width', 'missing'] }],
      options: [{ name: 'width', type: 'string' }],
    };

    expect(groupOptions(parsed)[0].options).toEqual([
      { name: 'width', type: 'string' },
    ]);
  });

  test('returns an empty array when there are no categories and no options', () => {
    expect(groupOptions({ categories: [], options: [] })).toEqual([]);
  });

  test('an option listed in multiple categories renders only in the first category that claims it', () => {
    const parsed: ParsedOptions = {
      categories: [
        { label: 'Layout', members: ['width'] },
        { label: 'Sizing', members: ['width'] },
      ],
      options: [{ name: 'width', type: 'string' }],
    };

    const groups = groupOptions(parsed);

    expect(groups[0].options).toEqual([{ name: 'width', type: 'string' }]);
    expect(groups[1].options).toEqual([]);
  });

  test('first-category-wins preserves ordering of the remaining unclaimed members', () => {
    const parsed: ParsedOptions = {
      categories: [
        { label: 'Layout', members: ['width'] },
        { label: 'Sizing', members: ['width', 'height'] },
      ],
      options: [
        { name: 'width', type: 'string' },
        { name: 'height', type: 'string' },
      ],
    };

    const groups = groupOptions(parsed);

    expect(groups[0].options).toEqual([{ name: 'width', type: 'string' }]);
    expect(groups[1].options).toEqual([{ name: 'height', type: 'string' }]);
  });
});
