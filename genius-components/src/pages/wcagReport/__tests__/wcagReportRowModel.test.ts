import { describe, expect, test } from 'bun:test';
import type { AxeResults, Result } from 'axe-core';

import type { SweepEntry } from '@/features/wcag';
import type { Widget } from '@/shared';
import { formatReportDate, toReportRow } from '../wcagReportRowModel';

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

const entry = (overrides: Partial<SweepEntry> = {}): SweepEntry => ({
  error: null,
  results: null,
  status: 'pending',
  ...overrides,
});

describe('toReportRow', () => {
  test('labels a pending widget with a placeholder and no badges', () => {
    expect(toReportRow(buildWidget(), entry())).toEqual({
      canExpand: false,
      category: 'General',
      name: 'Button',
      segments: [],
      statusLabel: '—',
      statusTitle: undefined,
      type: 'component',
    });
  });

  test('labels an in-flight check', () => {
    expect(
      toReportRow(buildWidget(), entry({ status: 'running' })),
    ).toMatchObject({
      canExpand: false,
      statusLabel: 'Checking…',
    });
  });

  test('labels a widget without an example', () => {
    expect(
      toReportRow(buildWidget(), entry({ status: 'skipped' })),
    ).toMatchObject({
      statusLabel: 'No example',
    });
  });

  test('carries the failure message as the status title', () => {
    expect(
      toReportRow(
        buildWidget(),
        entry({ error: 'render failed', status: 'error' }),
      ),
    ).toMatchObject({
      statusLabel: 'Error',
      statusTitle: 'render failed',
    });
  });

  test('replaces the label with summary badges once a check completes', () => {
    const row = toReportRow(
      buildWidget(),
      entry({
        results: buildResults({ violations: [buildRule()] }),
        status: 'done',
      }),
    );

    expect(row.canExpand).toBe(true);
    expect(row.statusLabel).toBeNull();
    expect(row.segments).toEqual([
      { key: 'failed', label: '1 violation', tone: 'danger' },
    ]);
  });

  test('prefers the display name and falls back for a blank category', () => {
    expect(
      toReportRow(
        buildWidget({ category: '', displayName: 'Primary button' }),
        entry(),
      ),
    ).toMatchObject({ category: '—', name: 'Primary button' });
  });
});

describe('formatReportDate', () => {
  test('renders a long-form date', () => {
    expect(formatReportDate(new Date('2026-09-04T10:00:00.000Z'))).toBe(
      '4 September 2026',
    );
  });
});
