import { describe, expect, test } from 'bun:test';

import { expectConsoleWarn } from '../../../../scripts/test-preload';
import { AutoCompleter } from '../AutoCompleter';

import type { AutoCompleteState } from '../types';

const complete = async (
  jsx: string,
  components: string[] = ['Foo', 'Bar'],
): Promise<string | { completed: string; state: AutoCompleteState }> =>
  AutoCompleter(components.map((name) => ({ name }))).complete(jsx, false);

describe('AutoCompleter elements', () => {
  test('leaves an already-closed element untouched', async () => {
    expect(await complete('<Foo></Foo>')).toBe('<Foo></Foo>');
  });

  test('leaves an already self-closed element untouched', async () => {
    expect(await complete('<Foo/>')).toBe('<Foo/>');
  });

  test('self-closes an element cut right after the tag name', async () => {
    expect(await complete('<Foo')).toBe('<Foo/>');
  });

  test('completes a partial tag name against the component list', async () => {
    expect(await complete('<Fo', ['Foo', 'Bar'])).toBe('<Foo/>');
  });

  test('drops an ambiguous partial tag name matching several components', async () => {
    expect(await complete('<Fo', ['Foo', 'Foz'])).toBe('');
  });

  test('drops a partial tag name matching no component', async () => {
    expect(await complete('<Zz', ['Foo', 'Bar'])).toBe('');
  });

  test('accepts any tag name when no component list is given', async () => {
    expect(await complete('<Weird', [])).toBe('<Weird/>');
  });

  test('drops an empty fragment-style tag', async () => {
    expect(await complete('<>')).toBe('');
  });

  test('closes a slash cut right before the closing angle bracket', async () => {
    expect(await complete('<Foo/')).toBe('<Foo/>');
  });

  test('closes nested elements from the innermost outward', async () => {
    expect(await complete('<Foo><Bar')).toBe('<Foo><Bar/></Foo>');
  });

  test('closes a nested element left open behind an already-closed sibling', async () => {
    expect(
      await complete('<Foo><Bar>text</Bar><Baz', ['Foo', 'Bar', 'Baz']),
    ).toBe('<Foo><Bar>text</Bar><Baz/></Foo>');
  });
});

describe('AutoCompleter props', () => {
  test('drops a bare boolean-style prop name cut at end of input', async () => {
    expect(await complete('<Foo disabled')).toBe('<Foo />');
  });

  test('keeps a dangling "=" with nothing after it', async () => {
    expect(await complete('<Foo disabled=')).toBe('<Foo disabled=/>');
  });

  test('closes an unterminated double-quoted prop value', async () => {
    expect(await complete('<Foo title="hello')).toBe('<Foo title="hello"/>');
  });

  test('leaves a fully-closed string prop and its tag alone', async () => {
    expect(await complete('<Foo title="hello">')).toBe(
      '<Foo title="hello"></Foo>',
    );
  });

  test('collapses an unclosed expression prop, discarding its raw contents', async () => {
    expect(await complete('<Foo onClick={foo')).toBe('<Foo onClick={}/>');
  });

  test('collapses a closed-brace expression prop missing the tag close', async () => {
    expect(await complete('<Foo onClick={foo}')).toBe('<Foo onClick={}/>');
  });

  test('preserves a fully-parseable expression prop containing an array literal', async () => {
    expect(await complete('<Foo prop={[1,2]}')).toBe('<Foo prop={[1,2]}/>');
  });

  test('drops a trailing bare prop name after already-complete props', async () => {
    expect(await complete('<Foo a="1" b={2} c')).toBe('<Foo a="1" b={2} />');
  });

  test('aborts the tag when a stray pipe character follows the tag name (CLOSE_TAG has no matching branch for it)', async () => {
    expect(await complete('<Foo |')).toBe('<Foo />');
  });
});

describe('AutoCompleter children', () => {
  test('closes an element left open around plain text', async () => {
    expect(await complete('<Foo>hello')).toBe('<Foo>hello</Foo>');
  });

  test('leaves already-closed text children untouched', async () => {
    expect(await complete('<Foo>hello</Foo>')).toBe('<Foo>hello</Foo>');
  });

  test('collapses an unclosed expression child, discarding its raw contents', async () => {
    expect(await complete('<Foo>{bar')).toBe('<Foo>{}</Foo>');
  });

  test('keeps a nested object literal inside an expression child', async () => {
    expect(await complete('<Foo>{ {a:1}')).toBe('<Foo>{ {a:1}}</Foo>');
  });
});

describe('AutoCompleter arrays', () => {
  test('leaves a fully-closed array untouched', async () => {
    expect(await complete('[1, 2, 3]')).toBe('[1, 2, 3]');
  });

  test('closes an array left open after its last item', async () => {
    expect(await complete('[1, 2, 3')).toBe('[1, 2, 3]');
  });

  test('closes a bare open bracket', async () => {
    expect(await complete('[')).toBe('[]');
  });

  test('drops a dangling top-level trailing comma before end of input', async () => {
    expect(await complete('[1, 2,')).toBe('[1, 2]');
  });

  test('keeps a trailing comma that is already followed by the closing bracket', async () => {
    expect(await complete('[1, 2, ]')).toBe('[1, 2, ]');
  });

  test('closes a nested object inside an unclosed array', async () => {
    expect(await complete('[{ a: 1 }, { b: 2')).toBe('[{ a: 1 }, { b: 2}]');
  });

  test('drops a trailing comma landing exactly at end of input inside an expression prop', async () => {
    expect(await complete('<Foo prop={[1,')).toBe('<Foo prop={[1]}/>');
  });
});

describe('AutoCompleter objects', () => {
  test('leaves a fully-closed object untouched', async () => {
    expect(await complete('{ a: 1, b: 2 }')).toBe('{ a: 1, b: 2 }');
  });

  test('closes an object left open after its last pair', async () => {
    expect(await complete('{ a: 1, b: 2')).toBe('{ a: 1, b: 2}');
  });

  test('closes a bare open brace', async () => {
    expect(await complete('{')).toBe('{}');
  });

  test('rewinds a dangling key with no value at all', async () => {
    expect(await complete('{ a: ')).toBe('{ }');
  });

  test('drops a dangling trailing comma before end of input', async () => {
    expect(await complete('{ a: 1, }')).toBe('{ a: 1}');
  });

  test('drops a trailing comma landing exactly at end of input inside an expression prop', async () => {
    expect(await complete('<Foo prop={{a:1,')).toBe('<Foo prop={{a:1}}/>');
  });
});

describe('AutoCompleter strings', () => {
  test('closes an unterminated double-quoted string', async () => {
    expect(await complete('"hello')).toBe('"hello"');
  });

  test('closes an unterminated single-quoted string', async () => {
    expect(await complete("'hello")).toBe("'hello'");
  });

  test('leaves an already-closed string untouched', async () => {
    expect(await complete('"hello"')).toBe('"hello"');
  });

  test('closes an unterminated string containing an escaped quote', async () => {
    expect(await complete('"he said \\"hi')).toBe('"he said \\"hi"');
  });

  test('drops a dangling trailing backslash when closing an unterminated string', async () => {
    expect(await complete('"abc\\')).toBe('"abc"');
  });
});

describe('AutoCompleter literals and numbers', () => {
  test('leaves a complete integer untouched', async () => {
    expect(await complete('123')).toBe('123');
  });

  test('leaves a complete negative number untouched', async () => {
    expect(await complete('-42')).toBe('-42');
  });

  test('leaves a complete decimal number untouched', async () => {
    expect(await complete('3.14')).toBe('3.14');
  });

  test('leaves complete boolean/null literals untouched', async () => {
    expect(await complete('true')).toBe('true');
    expect(await complete('false')).toBe('false');
    expect(await complete('null')).toBe('null');
  });

  test('produces no completion for a mid-typed keyword literal', async () => {
    expect(await complete('tru')).toBe('');
  });

  test('produces no completion for an unquoted bare word', async () => {
    expect(await complete('unquoted')).toBe('');
  });
});

describe('AutoCompleter empty/whitespace input', () => {
  test('returns an empty string unchanged', async () => {
    expect(await complete('')).toBe('');
  });

  test('returns whitespace-only input unchanged', async () => {
    expect(await complete('   ')).toBe('   ');
  });
});

describe('AutoCompleter malformed hex color preprocessing', () => {
  test('repairs a malformed quoted hex color before parsing (double quotes)', async () => {
    expectConsoleWarn('Malformed HEX color code found');
    expect(await complete('"pre"#ff0000"')).toBe('"pre #ff0000"');
  });

  test('repairs a malformed quoted hex color before parsing (single quotes)', async () => {
    expectConsoleWarn('Malformed HEX color code found');
    expect(await complete("'pre'#ABCDEF'")).toBe("'pre #ABCDEF'");
  });
});

describe('AutoCompleter prettify option', () => {
  test('pretty-prints a completed jsx tree when prettify is true', async () => {
    const result = await AutoCompleter([
      { name: 'Foo' },
      { name: 'Bar' },
    ]).complete('<Foo><Bar', true);

    expect(result).toBe('<Foo>\n  <Bar />\n</Foo>\n');
  });

  test('falls back to the unformatted result when prettier cannot parse it', async () => {
    const result = await AutoCompleter([]).complete('{ a: 1, b: 2', true);

    expect(result).toBe('{ a: 1, b: 2}');
  });
});

describe('AutoCompleter stateful parsing', () => {
  test('returns a plain string when no state argument is given', async () => {
    const result = await AutoCompleter([{ name: 'Foo' }]).complete(
      '<Foo',
      false,
    );

    expect(typeof result).toBe('string');
  });

  test('returns a { completed, state } shape when a state argument is given', async () => {
    const completer = AutoCompleter([{ name: 'Foo' }]);
    const result = await completer.complete('<Foo', false, {});

    expect(result).toEqual({
      completed: '<Foo/>',
      state: expect.objectContaining({ pos: expect.any(Number) }),
    });
  });

  test('carries state forward across incremental chunks of the same source', async () => {
    const completer = AutoCompleter([{ name: 'Foo' }]);
    let state: AutoCompleteState | undefined = {};
    let acc = '';

    for (const chunk of ['<Fo', 'o pr', 'op="hi', 'i">child</Foo>']) {
      acc += chunk;
      const result = await completer.complete(acc, false, state);

      if (typeof result === 'string') {
        throw new Error('expected a stateful result');
      }

      state = result.state;
    }

    expect(state).toBeDefined();
  });
});
