import { create } from 'zustand';

export type InteractionTab = 'details' | 'function' | 'options' | 'arguments';

interface InteractionEditorUiState {
  activeTab: InteractionTab;
  closeChangesPanel: () => void;
  isChangesPanelOpen: boolean;
  openChangesPanel: () => void;
  setActiveTab: (tab: InteractionTab) => void;
}

export const useInteractionEditorUiStore = create<InteractionEditorUiState>(
  (set) => ({
    activeTab: 'details',
    isChangesPanelOpen: false,

    closeChangesPanel: () => set({ isChangesPanelOpen: false }),
    openChangesPanel: () => set({ isChangesPanelOpen: true }),
    setActiveTab: (tab) => set({ activeTab: tab }),
  }),
);
