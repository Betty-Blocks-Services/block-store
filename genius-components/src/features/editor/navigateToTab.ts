import type { NavigateFunction } from 'react-router';

import { tabSelectionToSlug, type TabSelection } from '@/lib/routing/tabSlug';
import { useEditorStore } from '@/stores/editorStore';

export const navigateToTab = (
  selection: TabSelection,
  navigate: NavigateFunction,
): void => {
  const name = useEditorStore.getState().selectedName;

  if (!name) return;

  const slug = tabSelectionToSlug(selection);
  const base = `/component-editor/${encodeURIComponent(name)}`;

  void navigate(slug ? `${base}/${slug}` : base, { replace: true });
};
