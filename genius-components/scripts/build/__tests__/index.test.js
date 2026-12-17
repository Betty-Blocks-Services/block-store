import { describe, expect, test } from 'bun:test';

import { toJSON } from '../../../src/store';

import { isHidden, toComponentsFile, toComponentsJSON } from '../index.js';

describe('metadata flags', () => {
  test('isHidden reads metadata.hidden from a JSON string or an object', () => {
    expect(isHidden({ metadata: JSON.stringify({ hidden: true }) })).toBe(true);
    expect(isHidden({ metadata: { hidden: true } })).toBe(true);
    expect(isHidden({ metadata: '{}' })).toBe(false);
    expect(isHidden({ metadata: undefined })).toBe(false);
  });

  test('isHidden hides the components this set never offers', () => {
    expect(isHidden({ name: 'Each', metadata: '{}' })).toBe(true);
    expect(isHidden({ name: 'SimpleChart' })).toBe(true);
    expect(isHidden({ name: 'RichTextInput', metadata: '{}' })).toBe(false);
  });
});

const entry = (name, overrides = {}) => ({
  category: 'Content',
  description: `${name} description`,
  dependencies: [],
  example: `<${name} />`,
  jss: '{}',
  jsx: '<div className={classes.root}>{options.title}</div>',
  metadata: JSON.stringify({ type: 'CONTENT_COMPONENT', allowedTypes: [] }),
  name,
  optionsCategories: [],
  params: [{ name: 'title', type: 'string', default: 'Hello' }],
  triggers: [],
  type: 'component',
  ...overrides,
});

const withMetadata = (name, metadata, overrides = {}) =>
  entry(name, {
    metadata: JSON.stringify({
      type: 'CONTENT_COMPONENT',
      allowedTypes: [],
      ...metadata,
    }),
    ...overrides,
  });

describe('toComponentsJSON', () => {
  const build = (...entries) => {
    const { prefabs, templates } = toComponentsJSON(entries);
    return {
      prefabs: prefabs.map((prefab) => prefab.name),
      templates: templates.map((template) => template.name),
    };
  };

  test('a component gets a template and a prefab', async () => {
    expect(build(entry('Card'))).toEqual({
      prefabs: ['Card'],
      templates: ['Card'],
    });
  });

  test('a widget gets neither', async () => {
    expect(build(entry('Dashboard', { type: 'widget' }))).toEqual({
      prefabs: [],
      templates: [],
    });
  });

  test('a hidden component gets neither', async () => {
    expect(build(withMetadata('Repeat', { hidden: true }))).toEqual({
      prefabs: [],
      templates: [],
    });
  });

  test('a component hidden in the sidebar still gets a prefab, so plans can add it', async () => {
    const parent = entry('Card', {
      params: [{ name: 'children', type: 'ReactNode' }],
      prefab: '<Card><CardHeader title="a" /></Card>',
    });
    const child = withMetadata('CardHeader', { hiddenInSidebar: true });

    expect(build(child)).toEqual({
      prefabs: ['CardHeader'],
      templates: ['CardHeader'],
    });
    expect(build(parent, child)).toEqual({
      prefabs: ['Card', 'CardHeader'],
      templates: ['Card', 'CardHeader', 'CardHeader'],
    });
  });
});

describe('toComponentsFile', () => {
  test('carries every store entry next to the prefabs and templates', () => {
    const entries = [
      entry('Card'),
      entry('Dashboard', { type: 'widget' }),
      withMetadata('Repeat', { hidden: true }),
    ];

    const { components, prefabs, templates } = toComponentsFile(entries);

    expect(components).toEqual(entries);
    expect(prefabs.map((prefab) => prefab.name)).toEqual(['Card']);
    expect(templates.map((template) => template.name)).toEqual(['Card']);
  });
});

describe('deterministic output', () => {
  test('two builds of the same entries are byte-identical', () => {
    const entries = () => [
      entry('Card', {
        params: [
          { name: 'title', type: 'string', default: 'Hello' },
          { name: 'children', type: 'ReactNode' },
        ],
        prefab: '<Card title="a"><Card title="b" /></Card>',
      }),
    ];

    expect(JSON.stringify(toComponentsFile(entries()))).toBe(
      JSON.stringify(toComponentsFile(entries())),
    );
  });

  test('two builds of the real store are byte-identical', async () => {
    const rawComponents = await toJSON();

    expect(JSON.stringify(toComponentsJSON(rawComponents))).toBe(
      JSON.stringify(toComponentsJSON(rawComponents)),
    );
  });

  test('prefab structures carry no ids, parentIds or refs', () => {
    const { prefabs } = toComponentsJSON([
      entry('Card', {
        params: [
          { name: 'title', type: 'string', default: 'Hello' },
          { name: 'children', type: 'ReactNode' },
        ],
        prefab: '<Card title="a"><Card title="b" /></Card>',
      }),
    ]);
    const nodes = (node) => [node, ...node.descendants.flatMap(nodes)];

    prefabs.forEach((prefab) => {
      prefab.structure.flatMap(nodes).forEach((node) => {
        expect(node).not.toHaveProperty('id');
        expect(node).not.toHaveProperty('parentId');
        expect(node).not.toHaveProperty('ref');
        node.options.forEach((option) => {
          expect(option).not.toHaveProperty('id');
        });
      });
    });
  });

  test('every template carries option definitions without ids and with a position', () => {
    const { templates } = toComponentsJSON([
      entry('Card', {
        params: [
          { name: 'title', type: 'string', default: 'Hello' },
          { name: 'size', type: 'string', values: ['s', 'm'] },
        ],
      }),
    ]);

    expect(templates[0].optionDefinitions).toEqual([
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
    templates[0].optionDefinitions.forEach((definition) => {
      expect(definition).not.toHaveProperty('id');
    });
  });
});
