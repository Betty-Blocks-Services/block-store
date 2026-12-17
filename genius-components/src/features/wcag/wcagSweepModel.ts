import type { AxeResults } from 'axe-core';

import type { Widget } from '@/shared';
import { summarize, toErrorMessage, type WcagSummary } from './wcagResultModel';

export type SweepStatus = 'done' | 'error' | 'pending' | 'running' | 'skipped';

export type WidgetVerdict = 'failing' | 'passing' | 'reviewing';

export interface SweepEntry {
  error: string | null;
  results: AxeResults | null;
  status: SweepStatus;
}

export type SweepState = Record<string, SweepEntry>;

export interface SweepTotals {
  checked: number;
  failing: number;
  passing: number;
  reviewing: number;
}

export const PENDING_ENTRY: SweepEntry = {
  error: null,
  results: null,
  status: 'pending',
};

export const RUNNING_ENTRY: SweepEntry = {
  error: null,
  results: null,
  status: 'running',
};

export const SKIPPED_ENTRY: SweepEntry = {
  error: null,
  results: null,
  status: 'skipped',
};

export const doneEntry = (results: AxeResults): SweepEntry => ({
  error: null,
  results,
  status: 'done',
});

export const errorEntry = (error: unknown): SweepEntry => ({
  error: toErrorMessage(error),
  results: null,
  status: 'error',
});

export const withEntry = (
  state: SweepState,
  name: string,
  entry: SweepEntry,
): SweepState => ({ ...state, [name]: entry });

export const isCheckable = (widget: Widget): boolean =>
  Boolean(widget.example && widget.example.trim());

export const countCheckable = (widgets: Widget[]): number =>
  widgets.filter(isCheckable).length;

export const sortWidgetsForReport = (widgets: Widget[]): Widget[] =>
  [...widgets].sort((a, b) => {
    const byCategory = (a.category ?? '').localeCompare(b.category ?? '');

    return byCategory === 0 ? a.name.localeCompare(b.name) : byCategory;
  });

export const sweepEntry = (state: SweepState, name: string): SweepEntry =>
  state[name] ?? PENDING_ENTRY;

const UNRESOLVED_STATUSES: SweepStatus[] = ['pending', 'running'];

export const resolvedCount = (state: SweepState): number =>
  Object.values(state).filter(
    (entry) => !UNRESOLVED_STATUSES.includes(entry.status),
  ).length;

export const verdictFor = (summary: WcagSummary): WidgetVerdict => {
  if (summary.failed > 0) return 'failing';
  if (summary.incomplete > 0) return 'reviewing';

  return 'passing';
};

export const sweepTotals = (state: SweepState): SweepTotals => {
  const verdicts = Object.values(state).flatMap((entry) =>
    entry.status === 'done' && entry.results
      ? [verdictFor(summarize(entry.results))]
      : [],
  );

  return {
    checked: verdicts.length,
    failing: verdicts.filter((verdict) => verdict === 'failing').length,
    passing: verdicts.filter((verdict) => verdict === 'passing').length,
    reviewing: verdicts.filter((verdict) => verdict === 'reviewing').length,
  };
};

export const sweepProgress = (checked: number, total: number): number =>
  total === 0 ? 0 : Math.round((checked / total) * 100);

export const sweepTotalsLabel = (totals: SweepTotals): string =>
  `${totals.checked} checked · ${totals.failing} with violations · ${totals.reviewing} to review · ${totals.passing} passed`;
