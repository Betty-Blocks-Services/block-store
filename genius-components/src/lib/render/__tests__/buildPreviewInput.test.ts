import { afterEach, describe, expect, test } from 'bun:test';

import { expectConsoleError } from '../../../../scripts/test-preload';
import type { Widget } from '../../../shared/widget';
import {
  createComponents,
  createExample,
  parseWidgetDefaultOptions,
  prefixWidgetJsx,
  rankWidgetCategory,
} from '../buildPreviewInput';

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

const stubBabel = (code: string): void => {
  window.Babel = { transform: () => ({ code }) };
};

interface ReactElementLike {
  props: { children: unknown };
  type: unknown;
}

const isReactElementLike = (value: unknown): value is ReactElementLike =>
  typeof value === 'object' &&
  value !== null &&
  'type' in value &&
  'props' in value;

const isCallable = (value: unknown): value is () => unknown =>
  typeof value === 'function';

afterEach(() => {
  Reflect.deleteProperty(window, 'Babel');
});

describe('prefixWidgetJsx', () => {
  test('rewrites options.children to the local children binding', () => {
    expect(prefixWidgetJsx('{options.children}')).toBe('{children}');
  });

  test('prefixes Text, Image and Table tags with a $ to dodge global collisions', () => {
    expect(prefixWidgetJsx('<Text>a</Text><Image /><Table></Table>')).toBe(
      '<$Text>a</$Text><$Image /><$Table></$Table>',
    );
  });

  test('leaves unrelated jsx untouched', () => {
    expect(prefixWidgetJsx('<div className="a">hi</div>')).toBe(
      '<div className="a">hi</div>',
    );
  });
});

describe('parseWidgetDefaultOptions', () => {
  test('defaults to an empty object when params is undefined', () => {
    expect(parseWidgetDefaultOptions(undefined)).toEqual({});
  });

  test('collects params that carry a defined value', () => {
    const params = JSON.stringify([
      { name: 'label', value: 'Click me' },
      { name: 'size', value: 3 },
    ]);

    expect(parseWidgetDefaultOptions(params)).toEqual({
      label: 'Click me',
      size: 3,
    });
  });

  test('drops params with an undefined value', () => {
    const params = JSON.stringify([{ name: 'label' }]);

    expect(parseWidgetDefaultOptions(params)).toEqual({});
  });
});

describe('rankWidgetCategory', () => {
  test('ranks Containers, Content and Form Control widgets first', () => {
    expect(rankWidgetCategory(makeWidget({ category: 'Containers' }))).toBe(0);
    expect(rankWidgetCategory(makeWidget({ category: 'Content' }))).toBe(0);
    expect(rankWidgetCategory(makeWidget({ category: 'Form Control' }))).toBe(
      0,
    );
  });

  test('ranks every other category after', () => {
    expect(rankWidgetCategory(makeWidget({ category: 'Data' }))).toBe(1);
  });
});

describe('createComponents', () => {
  test('sorts priority categories first and generates a component per widget', () => {
    stubBabel('null');
    const data = makeWidget({ category: 'Data', name: 'DataGrid' });
    const container = makeWidget({ category: 'Containers', name: 'Box' });

    const output = createComponents([data, container]);

    expect(output.indexOf('const Box')).toBeLessThan(
      output.indexOf('const DataGrid'),
    );
  });

  test('wraps a (B)-prefixed jss function with B and theme', () => {
    stubBabel('null');
    const widget = makeWidget({ jss: '(B) => ({})' });

    expect(createComponents([widget])).toContain('((B) => ({}))(B)(theme)');
  });

  test('falls back to an empty styles object for an empty jss string', () => {
    stubBabel('null');
    const widget = makeWidget({ jss: '' });

    expect(createComponents([widget])).toContain('const styles = {};');
  });

  test('injects testOptions only for the matching widget name', () => {
    stubBabel('null');
    const target = makeWidget({ name: 'Target' });
    const other = makeWidget({ name: 'Other' });

    const matchingOutput = createComponents([target], { flag: true }, 'Target');
    const nonMatchingOutput = createComponents(
      [other],
      { flag: true },
      'Target',
    );

    expect(matchingOutput).toContain('const testOverrides = {"flag":true};');
    expect(nonMatchingOutput).toContain('const testOverrides = {};');
  });

  test('aliases Image, Table and Text to a $-prefixed binding', () => {
    stubBabel('null');
    const widget = makeWidget({ name: 'Text' });

    expect(createComponents([widget])).toContain('const $Text = Text;');
  });

  test('omits the $ alias for a widget outside the reserved names', () => {
    stubBabel('null');
    const widget = makeWidget({ name: 'Custom' });

    expect(createComponents([widget])).not.toContain('const $Custom');
  });

  test('wraps a transpile failure into a create-components error', () => {
    window.Babel = {
      transform: () => {
        throw new Error('bad jsx');
      },
    };
    expectConsoleError('Transpile error:');
    expectConsoleError('Create components error:');

    expect(() => createComponents([makeWidget()])).toThrow(
      'Failed to create components: Failed to transpile JSX: bad jsx',
    );
  });
});

describe('createExample', () => {
  test('rejects a non-array widgets argument', () => {
    const invalidWidgets: Widget[] = JSON.parse('null');
    expectConsoleError('Create example error:');

    expect(() => createExample(invalidWidgets, '<Test />', 'dev')).toThrow(
      'Failed to create example: Invalid widgets data',
    );
  });

  test('rejects an empty example string', () => {
    expectConsoleError('Create example error:');

    expect(() => createExample([makeWidget()], '', 'dev')).toThrow(
      'Failed to create example: Invalid example data',
    );
  });

  test('builds a runnable Example component from valid input', () => {
    stubBabel('React.createElement("div", null, "widget")');

    const Example = createExample([makeWidget()], '<Test />', 'dev');
    if (!isCallable(Example)) {
      throw new Error('Expected createExample to return a callable component');
    }

    const element = Example();
    if (!isReactElementLike(element)) {
      throw new Error('Expected a React-element-like return value');
    }

    expect(element.type).toBe('div');
    expect(element.props.children).toBe('widget');
  });

  test('propagates a component-creation failure as a create-example error', () => {
    window.Babel = {
      transform: () => {
        throw new Error('bad jsx');
      },
    };
    expectConsoleError('Transpile error:');
    expectConsoleError('Create components error:');
    expectConsoleError('Create example error:');

    expect(() => createExample([makeWidget()], '<Test />', 'dev')).toThrow(
      'Failed to create example: Failed to create components: Failed to transpile JSX: bad jsx',
    );
  });
});
