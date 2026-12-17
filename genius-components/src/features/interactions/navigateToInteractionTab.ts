import type { NavigateFunction } from 'react-router';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import type { InteractionTab } from '@/stores/interactionEditorUiStore';
import { interactionTabToSlug } from './interactionTabSlug';

export const navigateToInteractionTab = (
  tab: InteractionTab,
  navigate: NavigateFunction,
): void => {
  const name = useInteractionEditorStore.getState().selectedName;

  if (!name) return;

  const slug = interactionTabToSlug(tab);

  void navigate(`/interaction-editor/${encodeURIComponent(name)}/${slug}`, {
    replace: true,
  });
};
