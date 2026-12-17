import type { ReactElement } from 'react';

import { ChangeGroupNode } from './ChangeGroupNode';
import type { ChangeReviewMode } from './mode';
import { buildSaveLabel } from './saveLabel';
import type { ChangeReviewState } from './useChangeReview';
import { ValidationSummary } from './ValidationSummary';

export type { ChangeReviewMode } from './mode';

export interface ChangesPanelProps extends ChangeReviewState {
  mode?: ChangeReviewMode;
}

interface ModeCopy {
  discardLabel: string;
  emptyMessage: string;
  title: string;
}

const MODE_COPY: Record<ChangeReviewMode, ModeCopy> = {
  'ai-proposal': {
    discardLabel: 'Reject all',
    emptyMessage: 'Proposal resolved — nothing left to review.',
    title: 'Proposed changes',
  },
  manual: {
    discardLabel: 'Discard all',
    emptyMessage: 'No changes — draft matches the last save.',
    title: 'Changes',
  },
};

type SaveState = 'error' | 'none' | 'warning';

const SAVE_BUTTON_BASE =
  'cursor-pointer rounded-sm border px-5 py-3 text-base font-semibold hover:border-text-secondary disabled:cursor-not-allowed disabled:opacity-50';

const SAVE_STATE_CLASSES: Record<SaveState, string> = {
  error: 'border-danger bg-danger-bg text-danger',
  none: 'border-accent bg-accent text-accent-contrast',
  warning: 'border-warning bg-warning-bg text-warning',
};

const DISCARD_BUTTON_CLASSES =
  'cursor-pointer rounded-sm border border-border bg-transparent px-5 py-3 text-base font-semibold text-text hover:border-danger hover:text-danger disabled:cursor-not-allowed disabled:opacity-50';

export const ChangesPanel = ({
  count,
  groups,
  issues,
  mode = 'manual',
  onDiscardAll,
  onJump,
  onOpenCodeDiff,
  onRevertGroup,
  onRevertTarget,
  onSaveAll,
  saveDisabled,
}: ChangesPanelProps): ReactElement => {
  const copy = MODE_COPY[mode];
  const errorCount = issues.filter((issue) => issue.kind === 'error').length;
  const warningCount = issues.filter(
    (issue) => issue.kind === 'warning',
  ).length;
  const saveState: SaveState =
    mode !== 'manual'
      ? 'none'
      : errorCount > 0
        ? 'error'
        : warningCount > 0
          ? 'warning'
          : 'none';

  if (count === 0 && issues.length === 0) {
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-4 px-6 py-8 text-center text-base text-text-secondary">
        <span aria-hidden="true" className="text-[1.4rem] text-success">
          ✓
        </span>
        {copy.emptyMessage}
      </div>
    );
  }

  if (count === 0) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex items-center gap-4 border-b border-border px-5 py-5">
          <h3 className="m-0 text-base tracking-[0.01em]">{copy.title}</h3>
        </div>
        <ValidationSummary issues={issues} onJump={onJump} />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-4 border-b border-border px-5 py-5">
        <h3 className="m-0 text-base tracking-[0.01em]">{copy.title}</h3>
        <span className="rounded-full bg-surface-sunken px-4 py-1 text-xs font-bold text-text-secondary">
          {count}
        </span>
      </div>

      <ValidationSummary issues={issues} onJump={onJump} />

      <div className="min-h-0 flex-1 overflow-auto px-3 pt-3 pb-4">
        {groups.map((group) => (
          <ChangeGroupNode
            group={group}
            key={group.tab}
            mode={mode}
            onJump={onJump}
            onOpenCodeDiff={onOpenCodeDiff}
            onRevertGroup={onRevertGroup}
            onRevertTarget={onRevertTarget}
          />
        ))}
      </div>

      <div className="flex items-center gap-4 border-t border-border bg-surface-alt px-5 py-5">
        <button
          className={`${SAVE_BUTTON_BASE} ${SAVE_STATE_CLASSES[saveState]}`}
          disabled={saveDisabled}
          onClick={onSaveAll}
          type="button"
        >
          {saveState !== 'none' && (
            <span aria-hidden="true" className="mr-[0.3rem]">
              ⚠
            </span>
          )}
          {buildSaveLabel({ count, errorCount, mode, warningCount })}
        </button>
        <button
          className={DISCARD_BUTTON_CLASSES}
          onClick={onDiscardAll}
          type="button"
        >
          {copy.discardLabel}
        </button>
      </div>
    </div>
  );
};
