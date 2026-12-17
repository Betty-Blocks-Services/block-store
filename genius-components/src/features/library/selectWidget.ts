import type { NavigateFunction } from 'react-router';

import { useEditorStore } from '@/stores/editorStore';

export const selectWidget = (
  name: string,
  navigate: NavigateFunction,
): void => {
  if (useEditorStore.getState().selectedName === name) return;

  void navigate(`/component-editor/${encodeURIComponent(name)}`);
};
