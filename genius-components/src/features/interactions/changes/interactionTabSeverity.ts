import type { InteractionTab } from '@/stores/interactionEditorUiStore';
import type { StatusDotSeverity } from '@/ui';
import type { InteractionChangeGroupId, InteractionChangeTree } from './types';

const GROUP_TABS: Record<InteractionChangeGroupId, InteractionTab> = {
  arguments: 'arguments',
  details: 'details',
  function: 'function',
  options: 'options',
};

export const computeInteractionTabSeverity = (
  changeTree: InteractionChangeTree,
): Partial<Record<InteractionTab, StatusDotSeverity>> => {
  const severity: Partial<Record<InteractionTab, StatusDotSeverity>> = {};

  changeTree.groups.forEach((group) => {
    if (group.count === 0) return;

    severity[GROUP_TABS[group.groupId]] = 'changed';
  });

  return severity;
};
