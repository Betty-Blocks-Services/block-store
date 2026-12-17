import { describe, expect, test } from 'bun:test';
import type { AxeResults, NodeResult, Result } from 'axe-core';

import {
  conformanceLevel,
  criteriaTag,
  MISSING_TARGET_MESSAGE,
  resolveAxeTarget,
  summarize,
  summarySegments,
  toErrorMessage,
  toRuleRows,
  WCAG_TAGS,
} from '../wcagResultModel';

const buildNode = (failureSummary?: string): NodeResult => ({
  all: [],
  any: [],
  failureSummary,
  html: '<button></button>',
  none: [],
  target: ['button'],
});

const buildRule = (overrides: Partial<Result> = {}): Result => ({
  description: 'Rule description',
  help: 'Help',
  helpUrl: 'https://example.test/rule',
  id: 'rule-id',
  impact: 'minor',
  nodes: [],
  tags: ['wcag2a'],
  ...overrides,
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

describe('WCAG_TAGS', () => {
  test('targets WCAG 2.0 A/AA plus the 2.1 AA additions', () => {
    expect(WCAG_TAGS).toEqual(['wcag2a', 'wcag2aa', 'wcag21aa']);
  });
});

describe('conformanceLevel', () => {
  test('reports AAA when the AAA tag is present', () => {
    expect(conformanceLevel(['wcag2a', 'wcag2aaa'])).toBe('AAA');
  });

  test('reports AA for both the 2.0 and 2.1 AA tags', () => {
    expect(conformanceLevel(['wcag2aa'])).toBe('AA');
    expect(conformanceLevel(['wcag21aa'])).toBe('AA');
  });

  test('reports A when only the A tag is present', () => {
    expect(conformanceLevel(['wcag2a', 'cat.forms'])).toBe('A');
  });

  test('reports null when no level tag is present', () => {
    expect(conformanceLevel(['best-practice'])).toBeNull();
  });
});

describe('criteriaTag', () => {
  test('keeps success-criterion tags and drops level and non-wcag tags', () => {
    expect(criteriaTag(['cat.forms', 'wcag2a', 'wcag131', 'wcag412'])).toBe(
      'wcag131, wcag412',
    );
  });

  test('returns an empty string when only level tags are present', () => {
    expect(criteriaTag(['wcag2a', 'wcag21aa'])).toBe('');
  });
});

describe('toRuleRows', () => {
  test('orders violations by impact, then incomplete and passes by description', () => {
    const results = buildResults({
      incomplete: [
        buildRule({ description: 'Zebra review', id: 'i-z' }),
        buildRule({ description: 'Alpha review', id: 'i-a' }),
      ],
      passes: [
        buildRule({ description: 'Zebra pass', id: 'p-z' }),
        buildRule({ description: 'Alpha pass', id: 'p-a' }),
      ],
      violations: [
        buildRule({ description: 'Minor', id: 'v-minor', impact: 'minor' }),
        buildRule({
          description: 'Critical',
          id: 'v-critical',
          impact: 'critical',
        }),
        buildRule({
          description: 'Moderate',
          id: 'v-moderate',
          impact: 'moderate',
        }),
      ],
    });

    expect(toRuleRows(results).map((row) => row.id)).toEqual([
      'v-critical',
      'v-moderate',
      'v-minor',
      'i-a',
      'i-z',
      'p-a',
      'p-z',
    ]);
  });

  test('tags every row with its status', () => {
    const results = buildResults({
      incomplete: [buildRule({ id: 'i' })],
      passes: [buildRule({ id: 'p' })],
      violations: [buildRule({ id: 'v' })],
    });

    expect(toRuleRows(results).map((row) => row.status)).toEqual([
      'fail',
      'incomplete',
      'pass',
    ]);
  });

  test('sorts an unknown impact last', () => {
    const results = buildResults({
      violations: [
        buildRule({ id: 'unknown', impact: undefined }),
        buildRule({ id: 'serious', impact: 'serious' }),
      ],
    });

    expect(toRuleRows(results).map((row) => row.id)).toEqual([
      'serious',
      'unknown',
    ]);
  });

  test('strips the axe failure-summary preamble', () => {
    const results = buildResults({
      violations: [
        buildRule({
          nodes: [
            buildNode('Fix any of the following:\n  Element has no text'),
          ],
        }),
      ],
    });

    expect(toRuleRows(results)[0].failureSummary).toBe('Element has no text');
  });

  test('falls back to an empty failure summary when no node carries one', () => {
    const results = buildResults({
      violations: [buildRule({ nodes: [buildNode()] })],
    });

    expect(toRuleRows(results)[0].failureSummary).toBe('');
  });

  test('carries the criteria and level through to the row', () => {
    const results = buildResults({
      violations: [buildRule({ tags: ['wcag21aa', 'wcag143'] })],
    });

    expect(toRuleRows(results)[0]).toMatchObject({
      criteria: 'wcag143',
      level: 'AA',
    });
  });
});

describe('summarize', () => {
  test('counts each result group', () => {
    const results = buildResults({
      incomplete: [buildRule(), buildRule()],
      passes: [buildRule(), buildRule(), buildRule()],
      violations: [buildRule()],
    });

    expect(summarize(results)).toEqual({
      failed: 1,
      incomplete: 2,
      passed: 3,
    });
  });
});

describe('summarySegments', () => {
  test('emits one segment per non-empty group', () => {
    expect(summarySegments({ failed: 2, incomplete: 1, passed: 4 })).toEqual([
      { key: 'failed', label: '2 violations', tone: 'danger' },
      { key: 'incomplete', label: '1 to review', tone: 'warning' },
      { key: 'passed', label: '4 rules passed', tone: 'success' },
    ]);
  });

  test('uses singular wording for a count of one', () => {
    expect(summarySegments({ failed: 1, incomplete: 0, passed: 1 })).toEqual([
      { key: 'failed', label: '1 violation', tone: 'danger' },
      { key: 'passed', label: '1 rule passed', tone: 'success' },
    ]);
  });

  test('reports an empty run as having no applicable rules', () => {
    expect(summarySegments({ failed: 0, incomplete: 0, passed: 0 })).toEqual([
      { key: 'empty', label: 'No applicable rules', tone: 'warning' },
    ]);
  });
});

describe('resolveAxeTarget', () => {
  test('returns null when there is no container', () => {
    expect(resolveAxeTarget(null)).toBeNull();
  });

  test('prefers the rendered example over the container itself', () => {
    const container = document.createElement('div');
    const example = document.createElement('div');
    example.className = 'we-example';
    container.appendChild(example);

    expect(resolveAxeTarget(container)).toBe(example);
  });

  test('returns null when no example has rendered', () => {
    expect(resolveAxeTarget(document.createElement('div'))).toBeNull();
  });
});

describe('toErrorMessage', () => {
  test('uses the message of a real error', () => {
    expect(toErrorMessage(new Error('boom'))).toBe('boom');
  });

  test('stringifies anything else', () => {
    expect(toErrorMessage('plain')).toBe('plain');
    expect(toErrorMessage(42)).toBe('42');
  });
});

describe('MISSING_TARGET_MESSAGE', () => {
  test('explains that the preview has not rendered', () => {
    expect(MISSING_TARGET_MESSAGE).toContain('has not rendered a component');
  });
});
