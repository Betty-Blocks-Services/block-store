import type { ReactElement } from 'react';

import { isReadonly } from '@/lib/api';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useUiStore } from '@/stores/uiStore';
import { IconButton } from '@/ui';
import { InteractionChangeGroupNode } from './InteractionChangeGroupNode';
import type {
  InteractionChangeGroupId,
  InteractionChangeTree,
  InteractionRevertTarget,
} from './types';

const SAVE_BUTTON_CLASSES =
  'cursor-pointer rounded-sm border border-accent bg-accent px-5 py-3 text-base font-semibold text-accent-contrast hover:border-text-secondary disabled:cursor-not-allowed disabled:opacity-50';

const DISCARD_BUTTON_CLASSES =
  'cursor-pointer rounded-sm border border-border bg-transparent px-5 py-3 text-base font-semibold text-text hover:border-danger hover:text-danger disabled:cursor-not-allowed disabled:opacity-50';

export interface InteractionChangesPanelProps {
  changeTree: InteractionChangeTree;
  isVisible?: boolean;
  onClose: () => void;
}

export const InteractionChangesPanel = ({
  changeTree,
  isVisible = true,
  onClose,
}: InteractionChangesPanelProps): ReactElement => {
  const dirty = useInteractionEditorStore((state) => state.dirty);
  const theme = useUiStore((state) => state.theme);

  const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
  const canRevert = !isReadonly;

  const handleSave = (): void => {
    void useInteractionEditorStore.getState().save();
  };

  const handleDiscard = (): void => {
    useInteractionEditorStore.getState().discard();
  };

  const handleRevertGroup = (groupId: InteractionChangeGroupId): void => {
    useInteractionEditorStore.getState().revertGroup(groupId);
  };

  const handleRevertItem = (target: InteractionRevertTarget): void => {
    useInteractionEditorStore.getState().revertItem(target);
  };

  const closeButton = (
    <IconButton
      aria-label="Close changes panel"
      className="text-lg leading-none"
      onClick={onClose}
      size="small"
    >
      ×
    </IconButton>
  );

  if (!dirty) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex items-center justify-end border-b border-border px-3 py-3">
          {closeButton}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center text-base text-text-secondary">
          <span aria-hidden="true" className="text-[1.4rem] text-success">
            ✓
          </span>
          No changes — draft matches the last save.
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-4 border-b border-border px-5 py-5">
        <h3 className="m-0 text-base tracking-[0.01em]">Changes</h3>
        <span className="rounded-full bg-surface-sunken px-4 py-1 text-xs font-bold text-text-secondary">
          {changeTree.count}
        </span>
        <span className="flex-1" />
        {closeButton}
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-3 pt-3 pb-4">
        {changeTree.groups.map((group) => (
          <InteractionChangeGroupNode
            canRevert={canRevert}
            group={group}
            isVisible={isVisible}
            key={group.groupId}
            monacoTheme={monacoTheme}
            onRevertGroup={handleRevertGroup}
            onRevertItem={handleRevertItem}
          />
        ))}
      </div>

      <div className="flex items-center gap-4 border-t border-border bg-surface-alt px-5 py-5">
        <button
          className={SAVE_BUTTON_CLASSES}
          disabled={!dirty || isReadonly}
          onClick={handleSave}
          type="button"
        >
          Save
        </button>
        <button
          className={DISCARD_BUTTON_CLASSES}
          disabled={isReadonly}
          onClick={handleDiscard}
          type="button"
        >
          Discard all
        </button>
      </div>
    </div>
  );
};
