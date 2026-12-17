import type { NavigateFunction } from 'react-router';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';

export const selectInteraction = (
  name: string,
  navigate: NavigateFunction,
): void => {
  if (useInteractionEditorStore.getState().selectedName === name) return;

  void navigate(`/interaction-editor/${encodeURIComponent(name)}`);
};
