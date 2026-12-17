import { create } from 'zustand';

import { useEditorStore } from './editorStore';

export type EnvMode = 'dev' | 'prod';

export type PopoutMode = 'window';

interface PlaygroundState {
  envMode: EnvMode;
  pageVariableValues: Record<string, unknown>;
  popoutMode: PopoutMode | null;
  resetPageVariableValues: () => void;
  resetTestOptions: () => void;
  setEnvMode: (envMode: EnvMode) => void;
  setPageVariableValue: (name: string, value: unknown) => void;
  setPopoutMode: (popoutMode: PopoutMode | null) => void;
  setTestOption: (name: string, value: unknown) => void;
  testOptions: Record<string, unknown>;
}

export const usePlaygroundStore = create<PlaygroundState>((set) => ({
  envMode: 'dev',
  pageVariableValues: {},
  popoutMode: null,
  testOptions: {},

  setEnvMode: (envMode) => set({ envMode }),

  setPopoutMode: (popoutMode) => set({ popoutMode }),

  setTestOption: (name, value) => {
    set((state) => ({ testOptions: { ...state.testOptions, [name]: value } }));
  },

  resetTestOptions: () => set({ testOptions: {} }),

  setPageVariableValue: (name, value) => {
    set((state) => ({
      pageVariableValues: { ...state.pageVariableValues, [name]: value },
    }));
  },

  resetPageVariableValues: () => set({ pageVariableValues: {} }),
}));

let isPlaygroundSyncInitialized = false;

export const initPlaygroundSync = (): void => {
  if (isPlaygroundSyncInitialized) return;

  isPlaygroundSyncInitialized = true;

  useEditorStore.subscribe((state, previousState) => {
    if (state.switchCount === previousState.switchCount) return;

    usePlaygroundStore.getState().resetTestOptions();
    usePlaygroundStore.getState().resetPageVariableValues();
  });
};
