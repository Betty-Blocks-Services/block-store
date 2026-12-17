import type { ReactElement } from 'react';

import { DiffEditor } from '@/lib/monaco/DiffEditor';
import { InteractionChangeItemNode } from './InteractionChangeItemNode';
import {
  CHANGE_REVERT_BUTTON,
  changeKindDeltaClass,
  changeKindTextClass,
} from './interactionChangeNodeStyles';
import type {
  InteractionChangeGroup,
  InteractionChangeGroupId,
  InteractionRevertTarget,
} from './types';

export interface InteractionChangeGroupNodeProps {
  canRevert: boolean;
  group: InteractionChangeGroup;
  isVisible?: boolean;
  monacoTheme: string;
  onRevertGroup: (groupId: InteractionChangeGroupId) => void;
  onRevertItem: (target: InteractionRevertTarget) => void;
}

export const InteractionChangeGroupNode = ({
  canRevert,
  group,
  isVisible = true,
  monacoTheme,
  onRevertGroup,
  onRevertItem,
}: InteractionChangeGroupNodeProps): ReactElement | null => {
  if (group.count === 0) return null;

  return (
    <div className="mb-4">
      <div className="flex items-center gap-4 px-4 py-3">
        <span className="text-base font-semibold">{group.label}</span>
        <span className="rounded-full bg-surface-sunken px-4 py-1 text-xs font-bold text-text-secondary">
          {group.count}
        </span>
        <span className="flex-1" />
        {canRevert && (
          <button
            aria-label={`Revert all in ${group.label}`}
            className={CHANGE_REVERT_BUTTON}
            onClick={() => onRevertGroup(group.groupId)}
            title={`Revert all in ${group.label}`}
            type="button"
          >
            <span aria-hidden="true">↩</span>
          </button>
        )}
      </div>

      <div className="ml-2 flex flex-col gap-1 border-l border-border pl-6">
        {group.items.map((item) => (
          <InteractionChangeItemNode
            canRevert={canRevert}
            item={item}
            key={item.id}
            onRevertItem={onRevertItem}
          />
        ))}

        {group.codeHunk && (
          <div className="flex flex-col gap-2 px-4 py-3">
            <div className="flex items-center gap-4">
              <span
                className={`w-[0.9rem] flex-none text-center font-mono font-bold ${changeKindTextClass('modified')}`}
              >
                ~
              </span>
              <span className="font-mono text-sm text-text">
                {group.codeHunk.summary}
              </span>
              <span
                className={`rounded-sm px-2 py-1 font-mono text-xs font-bold ${changeKindDeltaClass('modified')}`}
              >
                +{group.codeHunk.delta.added}/−{group.codeHunk.delta.removed}
              </span>
            </div>
            <div className="h-[220px] overflow-hidden rounded-sm border border-border">
              <DiffEditor
                height="100%"
                isVisible={isVisible}
                language="javascript"
                modified={group.codeHunk.modified}
                original={group.codeHunk.original}
                theme={monacoTheme}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
