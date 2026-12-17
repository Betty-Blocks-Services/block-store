import { describe, expect, test } from 'bun:test';

import { parseRawToBlueprintInput } from '../blueprint.js';

const rawComponent = (params) => ({
  name: 'Card',
  params,
  jsx: '<div>{options.title}</div>',
  jss: '{}',
  metadata: JSON.stringify({ type: 'CONTENT_COMPONENT', allowedTypes: [] }),
  triggers: [],
  optionsCategories: [],
  dependencies: [],
});

describe('parseRawToBlueprintInput option definitions', () => {
  test('puts the option definitions on the blueprint input, without ids and with a position', () => {
    const { input } = parseRawToBlueprintInput(
      rawComponent([
        { name: 'title', type: 'string', default: 'Hello' },
        { name: 'size', type: 'string', values: ['s', 'm'] },
      ]),
    );

    expect(input.optionDefinitions).toEqual([
      {
        key: 'title',
        label: 'Title',
        type: 'TEXT',
        value: 'Hello',
        configuration: {},
        index: 0,
      },
      {
        key: 'size',
        label: 'Size',
        type: 'CUSTOM',
        value: 's',
        configuration: {
          allowedInput: [
            { name: 'S', value: 's' },
            { name: 'M', value: 'm' },
          ],
          as: 'BUTTONGROUP',
          dataType: 'string',
        },
        index: 1,
      },
    ]);
    input.optionDefinitions.forEach((definition) => {
      expect(definition).not.toHaveProperty('id');
      expect(definition).not.toHaveProperty('preserveBlueprintValue');
    });
  });

  test('keeps the option definitions equal to the options minus the blueprint-only flag', () => {
    const { input, options } = parseRawToBlueprintInput(
      rawComponent([{ name: 'items', type: 'string', default: '[]' }]),
    );

    expect(options[0].preserveBlueprintValue).toBe(true);
    expect(input.optionDefinitions[0]).toEqual({
      key: 'items',
      label: 'Items',
      type: 'TEXT',
      value: [],
      configuration: {},
      index: 0,
    });
  });

  test('skips params that never become options', () => {
    const { input } = parseRawToBlueprintInput(
      rawComponent([
        { name: 'className', type: 'string' },
        { name: 'children', type: 'ReactNode' },
        { name: 'title', type: 'string', default: 'Hello' },
      ]),
    );

    expect(input.optionDefinitions.map((definition) => definition.key)).toEqual(
      ['title'],
    );
  });
});
