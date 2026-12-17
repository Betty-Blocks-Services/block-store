import type { AxeResults, ImpactValue, Result } from 'axe-core';

export type WcagLevel = 'A' | 'AA' | 'AAA';

export type WcagRuleStatus = 'fail' | 'incomplete' | 'pass';

export type WcagTone = 'danger' | 'success' | 'warning';

export interface WcagRuleRow {
  criteria: string;
  description: string;
  failureSummary: string;
  helpUrl: string;
  id: string;
  level: WcagLevel | null;
  status: WcagRuleStatus;
}

export interface WcagSummary {
  failed: number;
  incomplete: number;
  passed: number;
}

export interface WcagSummarySegment {
  key: string;
  label: string;
  tone: WcagTone;
}

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa'];

export const PREVIEW_TARGET_SELECTOR = '.we-example';

export const MISSING_TARGET_MESSAGE =
  'Nothing to check yet — the preview has not rendered a component.';

const LEVEL_BY_TAG: [WcagLevel, string[]][] = [
  ['AAA', ['wcag2aaa']],
  ['AA', ['wcag21aa', 'wcag2aa']],
  ['A', ['wcag2a']],
];

const LEVEL_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag2aaa'];

const IMPACT_ORDER: ImpactValue[] = [
  'critical',
  'serious',
  'moderate',
  'minor',
];

const FAILURE_SUMMARY_PREFIX = /^Fix (any|all) of the following:\s*/i;

export const conformanceLevel = (tags: string[]): WcagLevel | null => {
  const match = LEVEL_BY_TAG.find(([, names]) =>
    names.some((name) => tags.includes(name)),
  );

  return match ? match[0] : null;
};

export const criteriaTag = (tags: string[]): string =>
  tags
    .filter((tag) => tag.startsWith('wcag') && !LEVEL_TAGS.includes(tag))
    .join(', ');

const impactRank = (impact: ImpactValue | null | undefined): number => {
  const index = IMPACT_ORDER.indexOf(impact ?? 'minor');

  return index === -1 ? IMPACT_ORDER.length : index;
};

const cleanFailureSummary = (summary: string | undefined): string =>
  (summary ?? '').replace(FAILURE_SUMMARY_PREFIX, '').trim();

const toRow = (rule: Result, status: WcagRuleStatus): WcagRuleRow => ({
  criteria: criteriaTag(rule.tags),
  description: rule.description,
  failureSummary: cleanFailureSummary(rule.nodes[0]?.failureSummary),
  helpUrl: rule.helpUrl,
  id: rule.id,
  level: conformanceLevel(rule.tags),
  status,
});

const byDescription = (a: Result, b: Result): number =>
  a.description.localeCompare(b.description);

export const toRuleRows = (results: AxeResults): WcagRuleRow[] => [
  ...[...results.violations]
    .sort((a, b) => impactRank(a.impact) - impactRank(b.impact))
    .map((rule) => toRow(rule, 'fail')),
  ...[...results.incomplete]
    .sort(byDescription)
    .map((rule) => toRow(rule, 'incomplete')),
  ...[...results.passes].sort(byDescription).map((rule) => toRow(rule, 'pass')),
];

export const summarize = (results: AxeResults): WcagSummary => ({
  failed: results.violations.length,
  incomplete: results.incomplete.length,
  passed: results.passes.length,
});

const pluralize = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

export const summarySegments = (summary: WcagSummary): WcagSummarySegment[] => {
  const segments: WcagSummarySegment[] = [];

  if (summary.failed > 0) {
    segments.push({
      key: 'failed',
      label: pluralize(summary.failed, 'violation', 'violations'),
      tone: 'danger',
    });
  }

  if (summary.incomplete > 0) {
    segments.push({
      key: 'incomplete',
      label: `${summary.incomplete} to review`,
      tone: 'warning',
    });
  }

  if (summary.passed > 0) {
    segments.push({
      key: 'passed',
      label: pluralize(summary.passed, 'rule passed', 'rules passed'),
      tone: 'success',
    });
  }

  if (segments.length > 0) return segments;

  return [{ key: 'empty', label: 'No applicable rules', tone: 'warning' }];
};

export const resolveAxeTarget = (container: Element | null): Element | null =>
  container?.querySelector(PREVIEW_TARGET_SELECTOR) ?? null;

export const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
