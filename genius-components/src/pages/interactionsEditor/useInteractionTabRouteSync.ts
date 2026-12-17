import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import {
  DEFAULT_INTERACTION_TAB,
  parseInteractionTabSlug,
} from '@/features/interactions';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useInteractionEditorUiStore } from '@/stores/interactionEditorUiStore';

export const useInteractionTabRouteSync = (): void => {
  const navigate = useNavigate();
  const { name, tab: tabSlug } = useParams<{ name?: string; tab?: string }>();

  const activeTab = useInteractionEditorUiStore((state) => state.activeTab);
  const selectedName = useInteractionEditorStore((state) => state.selectedName);

  useEffect(() => {
    if (!name || selectedName !== name) return;

    if (!tabSlug) {
      if (activeTab !== DEFAULT_INTERACTION_TAB) {
        useInteractionEditorUiStore
          .getState()
          .setActiveTab(DEFAULT_INTERACTION_TAB);
      }
      return;
    }

    const tab = parseInteractionTabSlug(tabSlug);

    if (!tab) {
      void navigate(`/interaction-editor/${encodeURIComponent(name)}`, {
        replace: true,
      });
      return;
    }

    if (activeTab !== tab) {
      useInteractionEditorUiStore.getState().setActiveTab(tab);
    }
  }, [activeTab, name, navigate, selectedName, tabSlug]);
};
