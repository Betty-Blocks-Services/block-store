import { describe, expect, test } from 'bun:test';

import { convertToPrefabs } from '../prefabs.js';

const blueprintsLibrary = {
  Tabs: {
    input: {
      allowedTypes: ['CONTAINER_COMPONENT'],
      interactions: [],
      jsx: '<div>{children}</div>',
      name: 'Tabs',
      orientation: 'HORIZONTAL',
      styles: '() => () => ({})',
      triggers: '[]',
      type: 'CONTAINER_COMPONENT',
    },
    options: [
      {
        configuration: {},
        key: 'defaultActiveTab',
        label: 'Default active tab',
        type: 'STATIC_OR_VARIABLE',
        value: '1',
      },
    ],
    optionCategories: [],
  },
};

const defaultActiveTabValue = (jsx) => {
  const { component } = convertToPrefabs({
    blueprintsLibrary,
    escapeValues: false,
    jsx,
    styleId: '',
  });

  return component.options.find((option) => option.key === 'defaultActiveTab')
    .value;
};

describe('convertToPrefabs static-or-variable normalization', () => {
  test('wraps a string prop in a single-element array', () => {
    expect(defaultActiveTabValue('<Tabs defaultActiveTab="2" />')).toEqual([
      '2',
    ]);
  });

  test('coerces a number prop to a string', () => {
    expect(defaultActiveTabValue('<Tabs defaultActiveTab={2} />')).toEqual([
      '2',
    ]);
  });

  test('keeps a boolean prop as a boolean', () => {
    expect(defaultActiveTabValue('<Tabs defaultActiveTab={false} />')).toEqual([
      false,
    ]);
  });

  test('falls back to the blueprint default for a null prop', () => {
    expect(defaultActiveTabValue('<Tabs defaultActiveTab={null} />')).toEqual([
      '1',
    ]);
  });

  test('falls back to an empty static for an object without a type', () => {
    expect(defaultActiveTabValue('<Tabs defaultActiveTab={{}} />')).toEqual([
      '',
    ]);
  });

  test('keeps a typed variable reference', () => {
    expect(
      defaultActiveTabValue(
        '<Tabs defaultActiveTab={{ type: "PAGE_VARIABLE", id: "pv-1" }} />',
      ),
    ).toEqual([{ id: 'pv-1', type: 'PAGE_VARIABLE' }]);
  });

  test('uses the blueprint default when the prop is absent', () => {
    expect(defaultActiveTabValue('<Tabs />')).toEqual(['1']);
  });
});

const convert = (jsx) =>
  convertToPrefabs({
    blueprintsLibrary,
    escapeValues: false,
    jsx,
    styleId: '',
  });

const nodes = (node) => [node, ...node.descendants.flatMap(nodes)];

describe('convertToPrefabs output carries no ids', () => {
  test('nodes have no id or parentId and options have no id', () => {
    const { component } = convert('<Tabs defaultActiveTab="2"><Tabs /></Tabs>');

    nodes(component).forEach((node) => {
      expect(node).not.toHaveProperty('id');
      expect(node).not.toHaveProperty('parentId');
      node.options.forEach((option) => {
        expect(option).not.toHaveProperty('id');
      });
    });
  });

  test('is identical for identical input', () => {
    const first = convert('<Tabs defaultActiveTab="2" />');
    const second = convert('<Tabs defaultActiveTab="2" />');

    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });
});
