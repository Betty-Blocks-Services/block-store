import { create } from 'zustand';

export type PaletteMode = 'action' | 'search' | null;

interface PaletteState {
  close: () => void;
  mode: PaletteMode;
  open: (mode: Exclude<PaletteMode, null>) => void;
}

export const usePaletteStore = create<PaletteState>((set) => ({
  mode: null,

  close: () => set({ mode: null }),
  open: (mode) => set({ mode }),
}));
