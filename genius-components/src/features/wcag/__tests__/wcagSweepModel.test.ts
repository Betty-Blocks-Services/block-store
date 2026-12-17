import { describe, expect, test } from 'bun:test';
import type { AxeResults, Result } from 'axe-core';

import type { Widget } from '@/shared';
import {
  countCheckable,
  doneEntry,
  errorEntry,
  isCheckable,
  PENDING_ENTRY,
  resolvedCount,
  RUNNING_ENTRY,
  SKIPPED_ENTRY,
  sortWidgetsForReport,
  sweepEntry,
  sweepProgress,
  sweepTotals,
  sweepTotalsLabel,
  verdictFor,
  withEntry,
  type SweepState,
} from '../wcagSweepModel';

const buildRule = (): Result => ({
  description: 'Rule description',
  help: 'Help',
  helpUrl: 'https://example.test/rule',
  id: 'rule-id',
  nodes: [],
  tags: ['wcag2a'],
});

const buildResults = (overrides: Partial<AxeResults> = {}): AxeResults => ({
  inapplicable: [],
  incomplete: [],
  passes: [],
  testEngine: { name: 'axe-core', version: '4.12.0' },
  testEnvironment: { userAgent: 'test', windowHeight: 768, windowWidth: 1024 },
  testRunner: { name: 'axe' },
  timestamp: '2026-01-01T00:00:00.000Z',
  toolOptions: {},
  url: 'http://localhost/',
  violations: [],
  ...overrides,
});

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Button',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

describe('isCheckable', () => {
  test('accepts a widget with a non-empty example', () => {
    expect(isCheckable(buildWidget({ example: '<Button />' }))).toBe(true);
  });

  test('rejects a missing or blank example', () => {
    expect(isCheckable(buildWidget())).toBe(false);
    expect(isCheckable(buildWidget({ example: '   ' }))).toBe(false);
  });
});

describe('countCheckable', () => {
  test('counts only the widgets with an example', () => {
    expect(
      countCheckable([
        buildWidget({ example: '<A />', name: 'A' }),
        buildWidget({ name: 'B' }),
        buildWidget({ example: '<C />', name: 'C' }),
      ]),
    ).toBe(2);
  });
});

describe('sortWidgetsForReport', () => {
  test('sorts by category, then by name', () => {
    const sorted = sortWidgetsForReport([
      buildWidget({ category: 'Layout', name: 'Row' }),
      buildWidget({ category: 'Content', name: 'Text' }),
      buildWidget({ category: 'Layout', name: 'Column' }),
      buildWidget({ category: 'Content', name: 'Image' }),
    ]);

    expect(sorted.map((widget) => widget.name)).toEqual([
      'Image',
      'Text',
      'Column',
      'Row',
    ]);
  });

  test('does not mutate the input', () => {
    const widgets = [buildWidget({ name: 'B' }), buildWidget({ name: 'A' })];

    sortWidgetsForReport(widgets);

    expect(widgets.map((widget) => widget.name)).toEqual(['B', 'A']);
  });
});

describe('sweepEntry', () => {
  test('falls back to the pending entry for an unknown widget', () => {
    expect(sweepEntry({}, 'Button')).toBe(PENDING_ENTRY);
  });

  test('returns the recorded entry when present', () => {
    const state = withEntry({}, 'Button', RUNNING_ENTRY);

    expect(sweepEntry(state, 'Button')).toBe(RUNNING_ENTRY);
  });
});

describe('withEntry', () => {
  test('adds an entry without mutating the previous state', () => {
    const before: SweepState = { Button: RUNNING_ENTRY };
    const after = withEntry(before, 'Text', SKIPPED_ENTRY);

    expect(after).toEqual({ Button: RUNNING_ENTRY, Text: SKIPPED_ENTRY });
    expect(before).toEqual({ Button: RUNNING_ENTRY });
  });
});

describe('doneEntry and errorEntry', () => {
  test('doneEntry carries the results', () => {
    const results = buildResults();

    expect(doneEntry(results)).toEqual({
      error: null,
      results,
      status: 'done',
    });
  });

  test('errorEntry carries the message', () => {
    expect(errorEntry(new Error('render failed'))).toEqual({
      error: 'render failed',
      results: null,
      status: 'error',
    });
  });
});

describe('verdictFor', () => {
  test('violations outrank pending reviews', () => {
    expect(verdictFor({ failed: 1, incomplete: 3, passed: 0 })).toBe('failing');
  });

  test('pending reviews outrank a clean pass', () => {
    expect(verdictFor({ failed: 0, incomplete: 1, passed: 5 })).toBe(
      'reviewing',
    );
  });

  test('nothing outstanding is a pass', () => {
    expect(verdictFor({ failed: 0, incomplete: 0, passed: 5 })).toBe('passing');
  });
});

describe('resolvedCount', () => {
  test('counts everything that is no longer pending or running', () => {
    const state: SweepState = {
      Column: doneEntry(buildResults()),
      Image: errorEntry('boom'),
      Row: RUNNING_ENTRY,
      Text: SKIPPED_ENTRY,
      Video: PENDING_ENTRY,
    };

    expect(resolvedCount(state)).toBe(3);
  });
});

describe('sweepTotals', () => {
  test('counts each verdict and ignores unfinished entries', () => {
    const state: SweepState = {
      Column: doneEntry(buildResults({ incomplete: [buildRule()] })),
      Image: doneEntry(buildResults()),
      Row: doneEntry(buildResults({ violations: [buildRule()] })),
      Text: RUNNING_ENTRY,
      Video: errorEntry('boom'),
    };

    expect(sweepTotals(state)).toEqual({
      checked: 3,
      failing: 1,
      passing: 1,
      reviewing: 1,
    });
  });

  test('is all zeroes for an empty sweep', () => {
    expect(sweepTotals({})).toEqual({
      checked: 0,
      failing: 0,
      passing: 0,
      reviewing: 0,
    });
  });
});

describe('sweepProgress', () => {
  test('reports a rounded percentage', () => {
    expect(sweepProgress(1, 3)).toBe(33);
    expect(sweepProgress(3, 3)).toBe(100);
  });

  test('is zero when there is nothing to check', () => {
    expect(sweepProgress(0, 0)).toBe(0);
  });
});

describe('sweepTotalsLabel', () => {
  test('summarises the sweep in one line', () => {
    expect(
      sweepTotalsLabel({ checked: 4, failing: 1, passing: 2, reviewing: 1 }),
    ).toBe('4 checked · 1 with violations · 1 to review · 2 passed');
  });
});
