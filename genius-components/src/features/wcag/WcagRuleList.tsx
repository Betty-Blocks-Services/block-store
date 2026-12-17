import type { ReactElement } from 'react';

import type { WcagRuleRow, WcagRuleStatus } from './wcagResultModel';

const STATUS_MARK: Record<WcagRuleStatus, string> = {
  fail: '✕',
  incomplete: '!',
  pass: '✓',
};

const STATUS_LABEL: Record<WcagRuleStatus, string> = {
  fail: 'Failed',
  incomplete: 'Needs review',
  pass: 'Passed',
};

const STATUS_MARK_CLASSES: Record<WcagRuleStatus, string> = {
  fail: 'bg-danger-bg text-danger',
  incomplete: 'bg-warning-bg text-warning',
  pass: 'bg-success-bg text-success',
};

const STATUS_TEXT_CLASSES: Record<WcagRuleStatus, string> = {
  fail: 'font-semibold text-text',
  incomplete: 'text-text',
  pass: 'text-text-secondary',
};

export interface WcagRuleListProps {
  rows: WcagRuleRow[];
}

export const WcagRuleList = ({ rows }: WcagRuleListProps): ReactElement => (
  <ul className="m-0 list-none divide-y divide-border overflow-hidden rounded-sm border border-border bg-surface p-0">
    {rows.map((row) => (
      <li className="flex items-stretch" key={row.id}>
        <span
          aria-label={STATUS_LABEL[row.status]}
          className={`flex w-8 flex-none items-center justify-center border-r border-border text-sm font-semibold ${STATUS_MARK_CLASSES[row.status]}`}
          role="img"
        >
          {STATUS_MARK[row.status]}
        </span>
        <div className="min-w-0 flex-1 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`text-sm ${STATUS_TEXT_CLASSES[row.status]}`}>
              {row.description}
            </span>
            {row.criteria && (
              <span className="text-xs text-text-secondary [font-family:monospace]">
                {row.criteria}
              </span>
            )}
            {row.level && (
              <span className="rounded-full bg-info-bg px-3 py-1 text-xs font-semibold text-info-text">
                WCAG {row.level}
              </span>
            )}
          </div>
          {row.status !== 'pass' && row.failureSummary && (
            <p className="m-0 mt-2 text-xs leading-[1.5] text-text-secondary">
              {row.failureSummary}
            </p>
          )}
          {row.status !== 'pass' && row.helpUrl && (
            <a
              className="mt-2 inline-block text-xs text-accent underline"
              href={row.helpUrl}
              rel="noreferrer"
              target="_blank"
            >
              Learn more
            </a>
          )}
        </div>
      </li>
    ))}
  </ul>
);
