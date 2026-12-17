import { create } from 'zustand';

import type { EditorTab } from '@/lib/changes';

export interface FocusRequest {
  fieldKey: string;
  occurrenceIndex?: number;
  openDiff?: boolean;
  revealLine?: number;
  subKey?: string;
  tab: EditorTab;
}

export type RightPaneView = 'changes' | 'playground' | 'wcag';

export type CodeSubTab = 'jss' | 'jsx' | 'packages';

export type PreviewSource = 'widget' | 'example' | 'prefab';

const TAB_PREVIEW_SOURCE: Record<EditorTab, PreviewSource> = {
  code: 'widget',
  data: 'widget',
  example: 'example',
  metadata: 'widget',
  options: 'widget',
  prefab: 'prefab',
};

interface ResolvePreviewSourceOverrideArgs {
  activeTab: EditorTab;
  override: PreviewSource | null;
  tab: EditorTab;
}

const resolvePreviewSourceOverride = ({
  activeTab,
  override,
  tab,
}: ResolvePreviewSourceOverrideArgs): PreviewSource | null =>
  tab !== activeTab && override !== null && override !== TAB_PREVIEW_SOURCE[tab]
    ? null
    : override;

interface EditorUiState {
  activeTab: EditorTab;
  clearFocusRequest: () => void;
  codeSubTab: CodeSubTab;
  focusRequest: FocusRequest | null;
  previewSourceOverride: PreviewSource | null;
  requestFocus: (request: FocusRequest) => void;
  rightPaneView: RightPaneView;
  setActiveTab: (tab: EditorTab) => void;
  setCodeSubTab: (subTab: CodeSubTab) => void;
  setPreviewSource: (source: PreviewSource) => void;
  setRightPaneView: (view: RightPaneView) => void;
}

export const useEditorUiStore = create<EditorUiState>((set) => ({
  activeTab: 'metadata',
  codeSubTab: 'jss',
  focusRequest: null,
  previewSourceOverride: null,
  rightPaneView: 'playground',

  clearFocusRequest: () => set({ focusRequest: null }),
  requestFocus: (request) =>
    set((state) => ({
      activeTab: request.tab,
      focusRequest: request,
      previewSourceOverride: resolvePreviewSourceOverride({
        activeTab: state.activeTab,
        override: state.previewSourceOverride,
        tab: request.tab,
      }),
    })),
  setActiveTab: (tab) =>
    set((state) => ({
      activeTab: tab,
      previewSourceOverride: resolvePreviewSourceOverride({
        activeTab: state.activeTab,
        override: state.previewSourceOverride,
        tab,
      }),
    })),
  setCodeSubTab: (subTab) => set({ codeSubTab: subTab }),
  setPreviewSource: (source) => set({ previewSourceOverride: source }),
  setRightPaneView: (view) => set({ rightPaneView: view }),
}));

export const selectPreviewSource = (state: EditorUiState): PreviewSource =>
  state.previewSourceOverride ?? TAB_PREVIEW_SOURCE[state.activeTab];
