import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import { DEFAULT_TAB, parseTabSlug } from '@/lib/routing/tabSlug';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';

export const useComponentTabRouteSync = (): void => {
  const navigate = useNavigate();
  const { componentName, tab: tabSlug } = useParams<{
    componentName?: string;
    tab?: string;
  }>();

  const activeTab = useEditorUiStore((state) => state.activeTab);
  const codeSubTab = useEditorUiStore((state) => state.codeSubTab);
  const selectedName = useEditorStore((state) => state.selectedName);

  useEffect(() => {
    if (!componentName || selectedName !== componentName) return;

    if (!tabSlug) {
      if (activeTab !== DEFAULT_TAB) {
        useEditorUiStore.getState().setActiveTab(DEFAULT_TAB);
      }
      return;
    }

    const selection = parseTabSlug(tabSlug);

    if (!selection) {
      void navigate(`/component-editor/${encodeURIComponent(componentName)}`, {
        replace: true,
      });
      return;
    }

    if (activeTab !== selection.tab) {
      useEditorUiStore.getState().setActiveTab(selection.tab);
    }

    if (
      selection.tab === 'code' &&
      selection.codeSubTab &&
      codeSubTab !== selection.codeSubTab
    ) {
      useEditorUiStore.getState().setCodeSubTab(selection.codeSubTab);
    }
  }, [activeTab, codeSubTab, componentName, navigate, selectedName, tabSlug]);
};
