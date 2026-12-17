import type { ReactElement } from 'react';

import type {
  ChangeHunk,
  ChangeKind,
  ChangeLocation,
  EditorTab,
  RevertTarget,
} from '@/lib/changes';
import {
  CHANGE_KIND_BASE,
  CHANGE_NODE_BADGE,
  CHANGE_NODE_BADGE_ERROR,
  CHANGE_ROW,
  CHANGE_SPACER,
  changeActionButtonClass,
  changeKindDeltaClass,
  changeKindTextClass,
} from './changeNodeStyles';
import type { ChangeReviewMode } from './mode';
import { handleRowKeyDown } from './rowKeyboard';

const KIND_GLYPHS: Record<ChangeKind, string> = {
  added: '+',
  modified: '~',
  moved: '→',
  removed: '−',
  reordered: '⇅',
};

const DIFF_TAB_LABELS: Record<EditorTab, string> = {
  code: 'Code-tab',
  data: 'Data',
  example: 'Example',
  metadata: 'Metadata',
  options: 'Options',
  prefab: 'Prefab',
};

const formatDelta = (delta: ChangeHunk['delta']): string => {
  if (delta.added > 0 && delta.removed > 0) {
    return `+${delta.added}/-${delta.removed}`;
  }
  if (delta.added > 0) return `+${delta.added}`;
  return `-${delta.removed}`;
};

export interface ChangeHunkNodeProps {
  hunk: ChangeHunk;
  mode: ChangeReviewMode;
  onOpenCodeDiff: (location: ChangeLocation, revealLine?: number) => void;
  onRevertTarget: (target: RevertTarget) => void;
}

export const ChangeHunkNode = ({
  hunk,
  mode,
  onOpenCodeDiff,
  onRevertTarget,
}: ChangeHunkNodeProps): ReactElement => {
  const openDiff = (): void => onOpenCodeDiff(hunk.location, hunk.revealLine);
  const openDiffLabel = `Open in ${DIFF_TAB_LABELS[hunk.location.tab]} diff`;

  return (
    <div>
      <div
        className={CHANGE_ROW}
        onClick={openDiff}
        onKeyDown={handleRowKeyDown(openDiff)}
        role="button"
        tabIndex={0}
      >
        <span
          className={`${CHANGE_KIND_BASE} ${changeKindTextClass(hunk.kind)}`}
        >
          {KIND_GLYPHS[hunk.kind]}
        </span>
        <span className="flex-none font-mono text-sm text-text">
          {hunk.summary}
        </span>
        <span
          className={`flex-none rounded-sm px-2 py-1 font-mono text-xs font-bold ${changeKindDeltaClass(hunk.kind)}`}
        >
          {formatDelta(hunk.delta)}
        </span>
        <span className="min-w-0 flex-[1_1_auto] truncate font-mono text-sm text-text-secondary">
          {hunk.snippet}
        </span>
        {hunk.hasError && (
          <span
            className={`${CHANGE_NODE_BADGE} ${CHANGE_NODE_BADGE_ERROR}`}
            title="Parse error"
          >
            ✕
          </span>
        )}
        <span className={CHANGE_SPACER} />
        <button
          className={changeActionButtonClass('default')}
          onClick={(event) => {
            event.stopPropagation();
            openDiff();
          }}
          title={openDiffLabel}
          type="button"
        >
          ↗
        </button>
        {mode === 'manual' && (
          <button
            className={changeActionButtonClass('revert')}
            onClick={(event) => {
              event.stopPropagation();
              onRevertTarget(hunk.revertTarget);
            }}
            title="Revert this hunk"
            type="button"
          >
            ↩
          </button>
        )}
      </div>
    </div>
  );
};
