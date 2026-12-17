import { afterEach, describe, expect, mock, test } from 'bun:test';

import { validate } from '@/lib/validation';
import type { WidgetParam } from '@/shared';
import { getOptionUsageNotes } from '../validation';

interface UsageSourceOverrides {
  example?: string;
  jss?: string;
  jsx?: string;
  params?: WidgetParam[];
  prefab?: string;
}

const buildUsageSource = ({
  example = '',
  jss = '{}',
  jsx = '<div />',
  params = [],
  prefab = '',
}: UsageSourceOverrides = {}): {
  example: string;
  jss: string;
  jsx: string;
  params: string;
  prefab: string;
} => ({
  example,
  jss,
  jsx,
  params: JSON.stringify(params),
  prefab,
});

describe('example/prefab validators allow an empty draft but validate real content', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'Babel');
  });

  test('an empty example value is valid without ever invoking Babel', () => {
    const transform = mock((): { code: string } => {
      throw new Error('should not be called for an empty value');
    });
    window.Babel = { transform };

    expect(validate('example', '   ', {})).toEqual({
      valid: true,
      errors: [],
    });
    expect(transform).not.toHaveBeenCalled();
  });

  test('a non-empty example value delegates to jsxValidator and surfaces its errors', () => {
    window.Babel = {
      transform: () => {
        const error: Error & { loc?: { column: number; line: number } } =
          new Error('Unexpected token');
        error.loc = { column: 4, line: 2 };
        throw error;
      },
    };

    const result = validate('example', '<Foo', {});

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual([
      { message: 'Unexpected token', line: 2, column: 5 },
    ]);
  });

  test('an empty prefab value is valid too, since prefab shares the same allowEmpty wrapper', () => {
    expect(validate('prefab', '', {})).toEqual({ valid: true, errors: [] });
  });
});

describe('getOptionUsageNotes: non-listed options', () => {
  test('flags a literal JSX option access that has no matching declared param', () => {
    const draft = buildUsageSource({ jsx: 'options.foo', params: [] });

    expect(getOptionUsageNotes(draft)).toEqual([
      'Non-listed option in JSX: "foo"',
    ]);
  });

  test('malformed params JSON is treated as no declared params, still flagging the literal access', () => {
    const draft = buildUsageSource({ jsx: 'options.foo' });
    const malformedDraft = { ...draft, params: 'not-json' };

    expect(getOptionUsageNotes(malformedDraft)).toEqual([
      'Non-listed option in JSX: "foo"',
    ]);
  });

  test('does not flag a literal option that matches a declared param', () => {
    const draft = buildUsageSource({
      jsx: 'options.foo',
      params: [{ name: 'foo', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('deduplicates a message reported by both jsx and jss', () => {
    const draft = buildUsageSource({
      jss: 'options.foo',
      jsx: 'options.foo',
      params: [],
    });

    expect(getOptionUsageNotes(draft)).toEqual([
      'Non-listed option in JSX: "foo"',
      'Non-listed option in JSS: "foo"',
    ]);
  });
});

describe('getOptionUsageNotes: declared-but-unused options', () => {
  test('flags a declared param that is never used anywhere', () => {
    const draft = buildUsageSource({
      jsx: '<div />',
      params: [{ name: 'tooltip', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual(['Non-used option: "tooltip"']);
  });

  test('does not flag an implicitly-used param name', () => {
    const draft = buildUsageSource({
      jsx: '<div />',
      params: [{ name: 'displayLogic', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('does not flag a platform-binding param type', () => {
    const draft = buildUsageSource({
      jsx: '<div />',
      params: [{ name: 'relatedModel', type: 'model' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('does not flag a param carrying a binding configuration flag', () => {
    const draft = buildUsageSource({
      jsx: '<div />',
      params: [
        {
          configuration: { generatesSchemaProperty: true },
          name: 'schemaBinding',
          type: 'variable',
        },
      ],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('does not flag a param referenced through a dependsOn configuration on another param', () => {
    const draft = buildUsageSource({
      jsx: '<div />',
      params: [
        { name: 'model', type: 'model' },
        {
          configuration: { dependsOn: 'assetProperty' },
          name: 'unused',
          type: 'variable',
        },
        { name: 'assetProperty', type: 'variable' },
      ],
    });

    expect(getOptionUsageNotes(draft)).toEqual(['Non-used option: "unused"']);
  });

  test('does not flag a param referenced through a condition.option configuration on another param', () => {
    const draft = buildUsageSource({
      jsx: '<div />',
      params: [
        {
          configuration: { condition: { option: 'sourceMode' } },
          name: 'dependent',
          type: 'variable',
        },
        { name: 'sourceMode', type: 'variable' },
      ],
    });

    expect(getOptionUsageNotes(draft)).toEqual([
      'Non-used option: "dependent"',
    ]);
  });

  test('does not flag a param whose name appears literally in the prefab or example source', () => {
    const draft = buildUsageSource({
      example: 'const iconName = "check";',
      jsx: '<div />',
      params: [{ name: 'iconName', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('does not flag a "children" param when the JSX renders {children}', () => {
    const draft = buildUsageSource({
      jsx: '<div>{children}</div>',
      params: [{ name: 'children', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('skips the declared-but-unused check entirely when JSX has dynamic option access', () => {
    const draft = buildUsageSource({
      jsx: 'options[dynamicKey]',
      params: [{ name: 'tooltip', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('skips the declared-but-unused check when JSS has dynamic option access, even if JSX does not', () => {
    const draft = buildUsageSource({
      jss: 'options[dynamicKey]',
      jsx: '<div />',
      params: [{ name: 'tooltip', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });

  test('skips the declared-but-unused check when JSX fails to parse', () => {
    const draft = buildUsageSource({
      jsx: 'const a = (',
      params: [{ name: 'tooltip', type: 'variable' }],
    });

    expect(getOptionUsageNotes(draft)).toEqual([]);
  });
});
