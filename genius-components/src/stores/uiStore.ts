import { create } from 'zustand';

export type Theme = 'light' | 'dark';

interface UiState {
  previewPaneWidth: number;
  setPreviewPaneWidth: (width: number) => void;
  setTheme: (theme: Theme) => void;
  theme: Theme;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'we-theme';
const PREVIEW_PANE_WIDTH_STORAGE_KEY = 'we-preview-pane-width';

export const PREVIEW_PANE_MIN_WIDTH = 320;
export const PREVIEW_PANE_MAX_WIDTH_CAP = 720;
export const PREVIEW_PANE_MAX_WIDTH_VIEWPORT_RATIO = 0.6;

const DEFAULT_PREVIEW_PANE_WIDTH = 380;

const getSystemTheme = (): Theme =>
  window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

const getStoredTheme = (): Theme | null => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
};

const getInitialTheme = (): Theme => getStoredTheme() ?? getSystemTheme();

const applyTheme = (theme: Theme): void => {
  document.documentElement.setAttribute('data-theme', theme);
};

export const getMaxPreviewPaneWidth = (): number =>
  Math.min(
    window.innerWidth * PREVIEW_PANE_MAX_WIDTH_VIEWPORT_RATIO,
    PREVIEW_PANE_MAX_WIDTH_CAP,
  );

export const clampPreviewPaneWidth = (width: number): number =>
  Math.min(Math.max(width, PREVIEW_PANE_MIN_WIDTH), getMaxPreviewPaneWidth());

const getStoredPreviewPaneWidth = (): number | null => {
  const stored = localStorage.getItem(PREVIEW_PANE_WIDTH_STORAGE_KEY);
  const parsed = stored ? Number(stored) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
};

const getInitialPreviewPaneWidth = (): number =>
  clampPreviewPaneWidth(
    getStoredPreviewPaneWidth() ?? DEFAULT_PREVIEW_PANE_WIDTH,
  );

export const useUiStore = create<UiState>((set, get) => ({
  previewPaneWidth: getInitialPreviewPaneWidth(),
  setPreviewPaneWidth: (width) => {
    const clamped = clampPreviewPaneWidth(width);
    localStorage.setItem(PREVIEW_PANE_WIDTH_STORAGE_KEY, String(clamped));
    set({ previewPaneWidth: clamped });
  },
  theme: getInitialTheme(),
  setTheme: (theme) => {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
    set({ theme });
  },
  toggleTheme: () => {
    const nextTheme = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(nextTheme);
  },
}));

let isUiStoreInitialized = false;

export const initUiStore = (): void => {
  if (isUiStoreInitialized) return;

  isUiStoreInitialized = true;

  applyTheme(getInitialTheme());

  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', (event) => {
      if (getStoredTheme()) return;

      const theme = event.matches ? 'dark' : 'light';
      applyTheme(theme);
      useUiStore.setState({ theme });
    });
};
