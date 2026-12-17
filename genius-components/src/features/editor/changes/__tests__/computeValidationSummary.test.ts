import { describe, expect, test } from 'bun:test';

import {
  collectDependencyFailures,
  computeValidationSummary,
} from '../computeValidationSummary';
import { makeWidget } from '../fixtures';

describe('computeValidationSummary: baseline', () => {
  test('a widget with nothing wrong produces no issues', () => {
    expect(computeValidationSummary(makeWidget())).toEqual([]);
  });
});

describe('computeValidationSummary: field errors', () => {
  test('a jss syntax error is reported with its line number appended', () => {
    const widget = makeWidget({ jss: '{ theme => (' });

    const issues = computeValidationSummary(widget);

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      id: 'error:jss:0',
      kind: 'error',
      location: { fieldKey: 'jss', tab: 'code' },
    });
    expect(issues[0].message).toContain('(line 1)');
  });

  test('a metadata json error carries no line number', () => {
    const widget = makeWidget({ metadata: 'not json' });

    const issues = computeValidationSummary(widget);

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      id: 'error:metadata:0',
      kind: 'error',
      location: { fieldKey: 'metadata', tab: 'metadata' },
    });
    expect(issues[0].message).not.toContain('(line');
  });

  test('each malformed field maps to its own tab', () => {
    const widget = makeWidget({
      optionsCategories: 'not json',
      triggers: 'not json',
    });

    const issues = computeValidationSummary(widget);

    expect(issues.map((issue) => issue.location.tab).sort()).toEqual([
      'data',
      'options',
    ]);
  });
});

describe('computeValidationSummary: option usage warnings', () => {
  test('an option referenced in jsx but not declared in params is a warning', () => {
    const widget = makeWidget({ jsx: 'options.foo' });

    const issues = computeValidationSummary(widget);

    expect(issues).toEqual([
      {
        id: 'warning:0',
        kind: 'warning',
        location: { fieldKey: 'params', subKey: 'foo', tab: 'options' },
        message: 'Non-listed option in JSX: "foo"',
      },
    ]);
  });

  test('a declared option never referenced anywhere is a warning', () => {
    const widget = makeWidget({
      params: JSON.stringify([{ name: 'unused', type: 'variable' }]),
    });

    const issues = computeValidationSummary(widget);

    expect(issues).toEqual([
      {
        id: 'warning:0',
        kind: 'warning',
        location: { fieldKey: 'params', subKey: 'unused', tab: 'options' },
        message: 'Non-used option: "unused"',
      },
    ]);
  });

  test('a declared option that is referenced produces no warning', () => {
    const widget = makeWidget({
      jsx: 'options.used',
      params: JSON.stringify([{ name: 'used', type: 'variable' }]),
    });

    expect(computeValidationSummary(widget)).toEqual([]);
  });
});

describe('computeValidationSummary: dependency failures', () => {
  test('a failure for a package still listed in dependencies becomes an error issue', () => {
    const widget = makeWidget({
      dependencies: JSON.stringify([
        { label: 'left-pad', package: 'left-pad' },
      ]),
    });

    const issues = computeValidationSummary(widget, [
      { message: 'failed to load', packageSpec: 'left-pad' },
    ]);

    expect(issues).toEqual([
      {
        id: 'dependency-failure:left-pad',
        kind: 'error',
        location: { fieldKey: 'dependencies', subKey: 'left-pad', tab: 'code' },
        message: 'failed to load',
      },
    ]);
  });

  test('a failure for a package no longer in dependencies is dropped', () => {
    const widget = makeWidget();

    const issues = computeValidationSummary(widget, [
      { message: 'failed to load', packageSpec: 'left-pad' },
    ]);

    expect(issues).toEqual([]);
  });

  test('malformed dependencies json falls back to no known packages', () => {
    const widget = makeWidget({ dependencies: 'not json' });

    const issues = computeValidationSummary(widget, [
      { message: 'failed to load', packageSpec: 'left-pad' },
    ]);

    expect(
      issues.some((issue) => issue.id.startsWith('dependency-failure')),
    ).toBe(false);
    expect(issues.some((issue) => issue.id === 'error:dependencies:0')).toBe(
      true,
    );
  });

  test('no dependency failures given yields no dependency-failure issues', () => {
    const widget = makeWidget({
      dependencies: JSON.stringify([
        { label: 'left-pad', package: 'left-pad' },
      ]),
    });

    expect(computeValidationSummary(widget)).toEqual([]);
  });
});

describe('collectDependencyFailures', () => {
  test('returns an empty array for an empty statuses record', () => {
    expect(collectDependencyFailures({})).toEqual([]);
  });

  test('drops entries that are not failed', () => {
    expect(
      collectDependencyFailures({
        lodash: { status: 'loaded' },
        react: { status: 'loading' },
      }),
    ).toEqual([]);
  });

  test('maps a failed entry with a message', () => {
    expect(
      collectDependencyFailures({
        'left-pad': { message: 'network error', status: 'failed' },
      }),
    ).toEqual([{ message: 'network error', packageSpec: 'left-pad' }]);
  });

  test('falls back to a generated message when none is provided', () => {
    expect(
      collectDependencyFailures({ 'left-pad': { status: 'failed' } }),
    ).toEqual([
      { message: 'Failed to load left-pad', packageSpec: 'left-pad' },
    ]);
  });

  test('handles a mix of failed and non-failed entries', () => {
    expect(
      collectDependencyFailures({
        lodash: { status: 'loaded' },
        'left-pad': { message: 'network error', status: 'failed' },
        react: { status: 'failed' },
      }),
    ).toEqual([
      { message: 'network error', packageSpec: 'left-pad' },
      { message: 'Failed to load react', packageSpec: 'react' },
    ]);
  });
});

describe('computeValidationSummary: composition order', () => {
  test('errors precede warnings which precede dependency failures', () => {
    const widget = makeWidget({
      dependencies: JSON.stringify([
        { label: 'left-pad', package: 'left-pad' },
      ]),
      jss: '{ theme => (',
      jsx: 'options.foo',
    });

    const issues = computeValidationSummary(widget, [
      { message: 'failed to load', packageSpec: 'left-pad' },
    ]);

    expect(issues.map((issue) => issue.kind)).toEqual([
      'error',
      'warning',
      'error',
    ]);
    expect(issues.map((issue) => issue.id)).toEqual([
      'error:jss:0',
      'warning:0',
      'dependency-failure:left-pad',
    ]);
  });
});
