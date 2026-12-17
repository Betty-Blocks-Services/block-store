import type { ReactElement } from 'react';

import type { ChangeLocation } from '@/lib/changes';
import type { ValidationIssue } from './computeValidationSummary';

export interface ValidationSummaryProps {
  issues: ValidationIssue[];
  onJump: (location: ChangeLocation) => void;
}

const ITEM_ICON_CLASSES: Record<ValidationIssue['kind'], string> = {
  error: 'bg-danger-bg text-danger',
  warning: 'bg-warning-bg text-warning',
};

const describeLocation = (location: ChangeLocation): string =>
  location.subKey
    ? `${location.tab} · ${location.subKey}`
    : `${location.tab} · ${location.fieldKey}`;

export const ValidationSummary = ({
  issues,
  onJump,
}: ValidationSummaryProps): ReactElement | null => {
  if (issues.length === 0) return null;

  const errors = issues.filter((issue) => issue.kind === 'error');
  const warnings = issues.filter((issue) => issue.kind === 'warning');

  return (
    <div className="flex flex-col gap-3 border-b border-border bg-surface-alt px-5 py-4">
      <div className="flex items-center gap-4 text-sm font-semibold">
        <span className="text-text-secondary">
          {issues.length} issue{issues.length === 1 ? '' : 's'}
        </span>
        {errors.length > 0 && (
          <span className="inline-flex items-center gap-2 text-danger">
            <span
              aria-hidden="true"
              className="block h-[6px] w-[6px] rounded-full bg-current"
            />
            {errors.length} error{errors.length === 1 ? '' : 's'}
          </span>
        )}
        {warnings.length > 0 && (
          <span className="inline-flex items-center gap-2 text-warning">
            <span
              aria-hidden="true"
              className="block h-[6px] w-[6px] rounded-full bg-current"
            />
            {warnings.length} warning{warnings.length === 1 ? '' : 's'}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {issues.map((issue) => (
          <button
            className="flex w-full items-center gap-4 rounded-sm border border-transparent px-4 py-2 text-left text-sm text-text hover:border-border hover:bg-surface"
            key={issue.id}
            onClick={() => onJump(issue.location)}
            type="button"
          >
            <span
              aria-hidden="true"
              className={`grid h-4 w-4 flex-none place-items-center rounded-sm text-xs font-bold ${ITEM_ICON_CLASSES[issue.kind]}`}
            >
              {issue.kind === 'error' ? '✕' : '!'}
            </span>
            <span className="min-w-0 flex-1 truncate">{issue.message}</span>
            <span className="flex-none font-mono text-xs text-text-secondary">
              {describeLocation(issue.location)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
