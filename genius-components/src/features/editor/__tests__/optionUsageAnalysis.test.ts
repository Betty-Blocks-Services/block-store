import { describe, expect, test } from 'bun:test';

import { analyzeOptionUsage } from '../optionUsageAnalysis';

describe('analyzeOptionUsage: literal options access', () => {
  test('member access on the options identifier is literal', () => {
    const usage = analyzeOptionUsage('options.foo');

    expect(usage?.literalOptionNames).toEqual(new Set(['foo']));
    expect(usage?.aliasOptionNames).toEqual(new Set(['foo']));
    expect(usage?.hasDynamicAccess).toBe(false);
  });

  test('computed access with a string literal key is literal', () => {
    const usage = analyzeOptionUsage("options['foo']");

    expect(usage?.literalOptionNames).toEqual(new Set(['foo']));
  });

  test('computed access with a dynamic key is flagged, not recorded', () => {
    const usage = analyzeOptionUsage('options[key]');

    expect(usage?.hasDynamicAccess).toBe(true);
    expect(usage?.literalOptionNames.size).toBe(0);
    expect(usage?.aliasOptionNames.size).toBe(0);
  });
});

describe('analyzeOptionUsage: alias resolution', () => {
  test('a direct alias of options is tracked but not literal', () => {
    const usage = analyzeOptionUsage('const o = options; o.foo;');

    expect(usage?.aliasOptionNames).toEqual(new Set(['foo']));
    expect(usage?.literalOptionNames.size).toBe(0);
  });

  test('resolveProps() call establishes an alias source', () => {
    const usage = analyzeOptionUsage('const o = resolveProps(); o.foo;');

    expect(usage?.aliasOptionNames).toEqual(new Set(['foo']));
    expect(usage?.literalOptionNames.size).toBe(0);
  });

  test('alias chains resolve transitively', () => {
    const usage = analyzeOptionUsage('const a = options; const b = a; b.foo;');

    expect(usage?.aliasOptionNames).toEqual(new Set(['foo']));
  });

  test('a conditional expression alias source resolves either branch', () => {
    const usage = analyzeOptionUsage(
      'const o = cond ? options : other; o.foo;',
    );

    expect(usage?.aliasOptionNames).toEqual(new Set(['foo']));
  });

  test('a logical expression alias source resolves the left operand', () => {
    const usage = analyzeOptionUsage('const o = options || fallback; o.foo;');

    expect(usage?.aliasOptionNames).toEqual(new Set(['foo']));
  });

  test('an unrelated variable is not treated as an alias', () => {
    const usage = analyzeOptionUsage('const o = somethingElse; o.foo;');

    expect(usage?.aliasOptionNames.size).toBe(0);
  });
});

describe('analyzeOptionUsage: destructuring', () => {
  test('destructuring the options identifier records literal names', () => {
    const usage = analyzeOptionUsage('const { a, b } = options;');

    expect(usage?.literalOptionNames).toEqual(new Set(['a', 'b']));
    expect(usage?.aliasOptionNames).toEqual(new Set(['a', 'b']));
  });

  test('destructuring an alias records names as non-literal', () => {
    const usage = analyzeOptionUsage('const o = options; const { a } = o;');

    expect(usage?.aliasOptionNames).toEqual(new Set(['a']));
    expect(usage?.literalOptionNames.size).toBe(0);
  });

  test('a string-literal key in a destructuring pattern is recorded by its value', () => {
    const usage = analyzeOptionUsage("const { 'weird-name': a } = options;");

    expect(usage?.literalOptionNames).toEqual(new Set(['weird-name']));
  });

  test('a rest element in a destructuring pattern flags dynamic access', () => {
    const usage = analyzeOptionUsage('const { a, ...rest } = options;');

    expect(usage?.hasDynamicAccess).toBe(true);
    expect(usage?.literalOptionNames).toEqual(new Set(['a']));
  });

  test('a computed key in a destructuring pattern is ignored', () => {
    const usage = analyzeOptionUsage('const { [key]: a } = options;');

    expect(usage?.literalOptionNames.size).toBe(0);
  });
});

describe('analyzeOptionUsage: children detection', () => {
  test('a bare children identifier reference counts as usage', () => {
    const usage = analyzeOptionUsage('<div>{children}</div>');

    expect(usage?.usesChildren).toBe(true);
  });

  test('destructuring children off options also flags usage', () => {
    const usage = analyzeOptionUsage('const { children } = options;');

    expect(usage?.usesChildren).toBe(true);
  });

  test('children used as a non-computed object property key is ignored', () => {
    const usage = analyzeOptionUsage('const obj = { children: 5 };');

    expect(usage?.usesChildren).toBe(false);
  });

  test('children used as a non-computed member property name is ignored', () => {
    const usage = analyzeOptionUsage('foo.children;');

    expect(usage?.usesChildren).toBe(false);
  });
});

describe('analyzeOptionUsage: parse failure contract', () => {
  test('unparseable source yields null', () => {
    expect(analyzeOptionUsage(')(')).toBeNull();
  });

  test('a truncated declaration yields null', () => {
    expect(analyzeOptionUsage('const a = ;')).toBeNull();
  });
});
