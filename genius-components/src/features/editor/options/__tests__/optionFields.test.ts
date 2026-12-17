import { describe, expect, test } from 'bun:test';

import {
  UNGROUPED_CONTAINER_ID,
  type OptionsContainer,
} from '@/lib/options/normalizedOptions';

import {
  collapseKeyOf,
  composeOption,
  getOptionDescription,
  getOptionLabel,
  getOptionRest,
  getOptionType,
  isOptionSortableId,
  optionIdFromSortable,
  optionSortableId,
} from '../optionFields';

describe('collapseKeyOf', () => {
  test('returns the ungrouped sentinel id for the ungrouped container', () => {
    const container: OptionsContainer = {
      id: 'anything',
      isUngrouped: true,
      label: 'Ungrouped',
      memberIds: [],
    };

    expect(collapseKeyOf(container)).toBe(UNGROUPED_CONTAINER_ID);
  });

  test('returns the label for a named category container', () => {
    const container: OptionsContainer = {
      id: 'cat-1',
      isUngrouped: false,
      label: 'Appearance',
      memberIds: [],
    };

    expect(collapseKeyOf(container)).toBe('Appearance');
  });
});

describe('sortable id helpers', () => {
  test('prefixes an option id into a sortable id', () => {
    expect(optionSortableId('className')).toBe('opt:className');
  });

  test('recognizes a prefixed sortable id', () => {
    expect(isOptionSortableId('opt:className')).toBe(true);
  });

  test('does not recognize an id without the option prefix', () => {
    expect(isOptionSortableId('className')).toBe(false);
    expect(isOptionSortableId('cat:className')).toBe(false);
  });

  test('strips the prefix back off to recover the option id', () => {
    expect(optionIdFromSortable('opt:className')).toBe('className');
  });

  test('round-trips an id through sortable-id and back', () => {
    const id = 'my-option';

    expect(optionIdFromSortable(optionSortableId(id))).toBe(id);
  });
});

describe('getOptionType', () => {
  test('returns the declared type', () => {
    expect(getOptionType({ type: 'number' })).toBe('number');
  });

  test('defaults to "string" when type is missing', () => {
    expect(getOptionType({})).toBe('string');
  });

  test('defaults to "string" when type is an empty string', () => {
    expect(getOptionType({ type: '' })).toBe('string');
  });

  test('defaults to "string" when type is a non-string value', () => {
    expect(getOptionType({ type: 42 })).toBe('string');
  });
});

describe('getOptionLabel / getOptionDescription', () => {
  test('returns the string label when present', () => {
    expect(getOptionLabel({ label: 'Class name' })).toBe('Class name');
  });

  test('returns an empty string when label is missing or not a string', () => {
    expect(getOptionLabel({})).toBe('');
    expect(getOptionLabel({ label: 123 })).toBe('');
  });

  test('returns the string description when present', () => {
    expect(getOptionDescription({ description: 'A class name' })).toBe(
      'A class name',
    );
  });

  test('returns an empty string when description is missing or not a string', () => {
    expect(getOptionDescription({})).toBe('');
    expect(getOptionDescription({ description: null })).toBe('');
  });
});

describe('getOptionRest', () => {
  test('drops the first-class keys and keeps everything else', () => {
    const option = {
      name: 'className',
      type: 'string',
      label: 'Class name',
      description: 'desc',
      configuration: { isComponentState: true },
      allowedInput: ['a', 'b'],
    };

    expect(getOptionRest(option)).toEqual({
      configuration: { isComponentState: true },
      allowedInput: ['a', 'b'],
    });
  });

  test('returns an empty object when the option has only first-class keys', () => {
    expect(
      getOptionRest({ name: 'x', type: 'string', label: 'X', description: '' }),
    ).toEqual({});
  });
});

describe('composeOption', () => {
  test('composes name, type and rest without label/description when blank', () => {
    expect(
      composeOption(
        { description: '', label: '', name: 'className', type: 'string' },
        { configuration: { isComponentState: true } },
      ),
    ).toEqual({
      name: 'className',
      type: 'string',
      configuration: { isComponentState: true },
    });
  });

  test('includes label and description when non-empty', () => {
    expect(
      composeOption(
        {
          description: 'A class name',
          label: 'Class name',
          name: 'className',
          type: 'string',
        },
        {},
      ),
    ).toEqual({
      name: 'className',
      type: 'string',
      label: 'Class name',
      description: 'A class name',
    });
  });

  test('rest properties come before label/description are appended', () => {
    const result = composeOption(
      { description: 'desc', label: 'Label', name: 'n', type: 'string' },
      { custom: true },
    );

    expect(Object.keys(result)).toEqual([
      'name',
      'type',
      'custom',
      'label',
      'description',
    ]);
  });
});
