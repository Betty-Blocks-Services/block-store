import { useState, type ReactElement } from 'react';

import type {
  ChangeGroup,
  ChangeLocation,
  EditorTab,
  RevertTarget,
} from '@/lib/changes';
import { ChangeHunkNode } from './ChangeHunkNode';
import { ChangeItemNode } from './ChangeItemNode';
import {
  CHANGE_COUNT,
  CHANGE_NODE_BADGE,
  CHANGE_NODE_BADGE_ERROR,
  CHANGE_NODE_BADGE_WARNING,
  CHANGE_NODE_CHILDREN,
  CHANGE_ROW,
  CHANGE_SPACER,
  changeActionButtonClass,
  changeChevronClass,
  changeKindAggregateClass,
} from './changeNodeStyles';
import type { ChangeReviewMode } from './mode';
import { handleRowKeyDown } from './rowKeyboard';

const TAB_LABELS: Record<EditorTab, string> = {
  code: 'Code',
  data: 'Data',
  example: 'Example',
  metadata: 'Metadata',
  options: 'Options',
  prefab: 'Prefab',
};

export interface ChangeGroupNodeProps {
  group: ChangeGroup;
  mode: ChangeReviewMode;
  onJump: (location: ChangeLocation) => void;
  onOpenCodeDiff: (location: ChangeLocation, revealLine?: number) => void;
  onRevertGroup: (tab: EditorTab) => void;
  onRevertTarget: (target: RevertTarget) => void;
}

export const ChangeGroupNode = ({
  group,
  mode,
  onJump,
  onOpenCodeDiff,
  onRevertGroup,
  onRevertTarget,
}: ChangeGroupNodeProps): ReactElement | null => {
  const [isOpen, setIsOpen] = useState(true);

  if (group.count === 0) return null;

  const toggle = (): void => setIsOpen((prev) => !prev);

  return (
    <div data-open={isOpen || undefined}>
      <div
        className={CHANGE_ROW}
        onClick={toggle}
        onKeyDown={handleRowKeyDown(toggle)}
        role="button"
        tabIndex={0}
      >
        <span aria-hidden="true" className={changeChevronClass(isOpen)} />
        <span className="shrink-0 text-base font-semibold">
          {TAB_LABELS[group.tab]}
        </span>
        {group.aggregateKinds.length > 0 && (
          <span className="flex gap-1">
            {group.aggregateKinds.map((kind) => (
              <i
                className={`block h-[5px] w-[14px] rounded-[2px] ${changeKindAggregateClass(kind)}`}
                key={kind}
              />
            ))}
          </span>
        )}
        <span className={CHANGE_SPACER} />
        {group.errorCount > 0 && (
          <span
            className={`${CHANGE_NODE_BADGE} ${CHANGE_NODE_BADGE_ERROR}`}
            title={`${group.errorCount} error${group.errorCount === 1 ? '' : 's'}`}
          >
            {group.errorCount}
          </span>
        )}
        {group.warningCount > 0 && (
          <span
            className={`${CHANGE_NODE_BADGE} ${CHANGE_NODE_BADGE_WARNING}`}
            title={`${group.warningCount} warning${group.warningCount === 1 ? '' : 's'}`}
          >
            {group.warningCount}
          </span>
        )}
        <span className={CHANGE_COUNT}>{group.count}</span>
        {mode === 'manual' && (
          <button
            className={changeActionButtonClass('revert')}
            onClick={(event) => {
              event.stopPropagation();
              onRevertGroup(group.tab);
            }}
            title={`Revert all in ${TAB_LABELS[group.tab]}`}
            type="button"
          >
            ↩
          </button>
        )}
      </div>

      {isOpen && (
        <div className={CHANGE_NODE_CHILDREN}>
          {group.codeHunks.map((hunk) => (
            <ChangeHunkNode
              hunk={hunk}
              key={hunk.id}
              mode={mode}
              onOpenCodeDiff={onOpenCodeDiff}
              onRevertTarget={onRevertTarget}
            />
          ))}
          {group.items.map((item) => (
            <ChangeItemNode
              item={item}
              key={item.id}
              mode={mode}
              onJump={onJump}
              onRevertTarget={onRevertTarget}
            />
          ))}
        </div>
      )}
    </div>
  );
};
