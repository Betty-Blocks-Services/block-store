import { describe, expect, test } from 'bun:test';

import type { ChangeGroup, EditorTab } from '@/lib/changes';
import {
  computeFieldSeverity,
  computeTabSeverity,
  getChangedTabs,
} from '../severity';
import type { ValidationIssue } from '../computeValidationSummary';

const makeIssue = (
  overrides: Partial<ValidationIssue> & Pick<ValidationIssue, 'location'>,
): ValidationIssue => ({
  id: 'issue',
  kind: 'error',
  message: '',
  ...overrides,
});

const makeChangeGroup = (
  overrides: Partial<ChangeGroup> & Pick<ChangeGroup, 'count' | 'tab'>,
): ChangeGroup => ({
  aggregateKinds: [],
  codeHunks: [],
  errorCount: 0,
  items: [],
  warningCount: 0,
  ...overrides,
});

describe('computeTabSeverity: precedence is error > warning > changed > none', () => {
  test('an error on a tab wins even when it is also changed and warned', () => {
    const issues = [
      makeIssue({ kind: 'error', location: { fieldKey: 'jsx', tab: 'code' } }),
      makeIssue({
        kind: 'warning',
        location: { fieldKey: 'jsx', tab: 'code' },
      }),
    ];

    const severities = computeTabSeverity({ changedTabs: ['code'], issues });

    expect(severities.code).toBe('error');
  });

  test('a warning wins over a mere change', () => {
    const issues = [
      makeIssue({
        kind: 'warning',
        location: { fieldKey: 'params', tab: 'options' },
      }),
    ];

    const severities = computeTabSeverity({
      changedTabs: ['options'],
      issues,
    });

    expect(severities.options).toBe('warning');
  });

  test('a changed tab with no issues is "changed"', () => {
    const severities = computeTabSeverity({
      changedTabs: ['metadata'],
      issues: [],
    });

    expect(severities.metadata).toBe('changed');
  });

  test('an untouched tab with no issues is "none"', () => {
    const severities = computeTabSeverity({ changedTabs: [], issues: [] });

    expect(severities.data).toBe('none');
  });

  test('every editor tab is present in the result', () => {
    const severities = computeTabSeverity({ changedTabs: [], issues: [] });

    expect(Object.keys(severities).sort()).toEqual(
      ['code', 'data', 'example', 'metadata', 'options', 'prefab'].sort(),
    );
  });

  test('issues on other tabs do not leak into an unrelated tab', () => {
    const issues = [
      makeIssue({ kind: 'error', location: { fieldKey: 'jsx', tab: 'code' } }),
    ];

    const severities = computeTabSeverity({ changedTabs: [], issues });

    expect(severities.data).toBe('none');
  });
});

describe('computeFieldSeverity: precedence is error > warning > changed > none', () => {
  test('an error on the field wins over a change', () => {
    const issues = [
      makeIssue({ kind: 'error', location: { fieldKey: 'jsx', tab: 'code' } }),
    ];

    expect(
      computeFieldSeverity({ fieldKey: 'jsx', hasChanged: true, issues }),
    ).toBe('error');
  });

  test('a warning on the field wins over a change', () => {
    const issues = [
      makeIssue({
        kind: 'warning',
        location: { fieldKey: 'jsx', tab: 'code' },
      }),
    ];

    expect(
      computeFieldSeverity({ fieldKey: 'jsx', hasChanged: true, issues }),
    ).toBe('warning');
  });

  test('a changed field with no issues is "changed"', () => {
    expect(
      computeFieldSeverity({ fieldKey: 'jsx', hasChanged: true, issues: [] }),
    ).toBe('changed');
  });

  test('an untouched field with no issues is "none"', () => {
    expect(
      computeFieldSeverity({ fieldKey: 'jsx', hasChanged: false, issues: [] }),
    ).toBe('none');
  });

  test('an issue on a different field does not affect this field', () => {
    const issues = [
      makeIssue({ kind: 'error', location: { fieldKey: 'jss', tab: 'code' } }),
    ];

    expect(
      computeFieldSeverity({ fieldKey: 'jsx', hasChanged: false, issues }),
    ).toBe('none');
  });
});

describe('getChangedTabs', () => {
  test('groups with a zero count are excluded', () => {
    const groups = [
      makeChangeGroup({ count: 0, tab: 'code' }),
      makeChangeGroup({ count: 2, tab: 'options' }),
    ];

    expect(getChangedTabs(groups)).toEqual(['options']);
  });

  test('an empty list of groups yields an empty list of tabs', () => {
    expect(getChangedTabs([])).toEqual([]);
  });

  test('every group with a positive count is mapped, in order', () => {
    const tabs: EditorTab[] = ['metadata', 'code', 'data'];
    const groups = tabs.map((tab) => makeChangeGroup({ count: 1, tab }));

    expect(getChangedTabs(groups)).toEqual(tabs);
  });
});
