import { describe, expect, test } from 'bun:test';

import {
  getWidgetFormatter,
  type WidgetFormatterKey,
} from '../widgetFormatter';

const allKeys: WidgetFormatterKey[] = [
  'jsx',
  'example',
  'prefab',
  'jss',
  'params',
  'metadata',
  'pagevariables',
  'triggers',
  'optionsCategories',
  'dependencies',
];

describe('getWidgetFormatter: every known key resolves to a formatter', () => {
  test.each(allKeys)('%s has a formatter registered', (key) => {
    expect(getWidgetFormatter(key)).toBeInstanceOf(Function);
  });
});

describe('getWidgetFormatter: JSON-backed keys format as JSON', () => {
  test('params reformats a compact array with prettier spacing', async () => {
    const format = getWidgetFormatter('params');
    const result = await format!('[{"name":"foo","type":"string"}]');

    expect(result).toBe('[{ "name": "foo", "type": "string" }]\n');
  });

  test('metadata and pagevariables share the JSON formatting behaviour', async () => {
    const metadataFormat = getWidgetFormatter('metadata');
    const pagevariablesFormat = getWidgetFormatter('pagevariables');
    const source = '{"allowedTypes":["a"],"type":"string"}';

    expect(await metadataFormat!(source)).toBe(
      await pagevariablesFormat!(source),
    );
  });

  test('a trailing semicolon on JSON source is stripped before formatting', async () => {
    const format = getWidgetFormatter('params');

    expect(await format!('[]')).toBe(await format!('[];'));
  });
});

describe('getWidgetFormatter: JSX-backed keys format as expressions', () => {
  test('jsx reformats an object expression with prettier spacing', async () => {
    const format = getWidgetFormatter('jsx');
    const result = await format!('({foo:1,bar:2})');

    expect(result).toBe('{ foo: 1, bar: 2 }');
  });

  test('example and prefab share the jsx formatting behaviour', async () => {
    const exampleFormat = getWidgetFormatter('example');
    const prefabFormat = getWidgetFormatter('prefab');
    const source = '({foo:1})';

    expect(await exampleFormat!(source)).toBe(await prefabFormat!(source));
  });
});

describe('getWidgetFormatter: jss key formats as an expression', () => {
  test('jss reformats an object expression, converting to single quotes', async () => {
    const format = getWidgetFormatter('jss');
    const result = await format!('({root:{color:"red"}})');

    expect(result).toBe("{ root: { color: 'red' } }");
  });
});

describe('getWidgetFormatter: malformed source falls back unchanged', () => {
  test('unparseable JSON is returned as-is rather than throwing', async () => {
    const format = getWidgetFormatter('params');
    const source = '{not valid json';

    expect(await format!(source)).toBe(source);
  });

  test('unparseable jsx is returned as-is rather than throwing', async () => {
    const format = getWidgetFormatter('jsx');
    const source = '({foo: )';

    expect(await format!(source)).toBe(source);
  });

  test('an empty string is returned unchanged', async () => {
    const format = getWidgetFormatter('params');

    expect(await format!('')).toBe('');
  });
});
