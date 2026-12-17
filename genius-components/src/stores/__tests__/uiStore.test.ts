import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import {
  clampPreviewPaneWidth,
  getMaxPreviewPaneWidth,
  initUiStore,
  PREVIEW_PANE_MAX_WIDTH_CAP,
  PREVIEW_PANE_MAX_WIDTH_VIEWPORT_RATIO,
  PREVIEW_PANE_MIN_WIDTH,
  useUiStore,
} from '../uiStore';

class MemoryStorage {
  private readonly values = new Map<string, string>();

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

type MatchMediaListener = (event: { matches: boolean }) => void;

const matchMediaListeners = new Map<string, MatchMediaListener[]>();

const matchMedia = (
  query: string,
): {
  addEventListener: (type: string, listener: MatchMediaListener) => void;
  matches: boolean;
  media: string;
  removeEventListener: (type: string, listener: MatchMediaListener) => void;
} => ({
  addEventListener: (_type, listener) => {
    matchMediaListeners.set(query, [
      ...(matchMediaListeners.get(query) ?? []),
      listener,
    ]);
  },
  matches: false,
  media: query,
  removeEventListener: (_type, listener) => {
    matchMediaListeners.set(
      query,
      (matchMediaListeners.get(query) ?? []).filter(
        (candidate) => candidate !== listener,
      ),
    );
  },
});

const emitColorSchemeChange = (matches: boolean): void => {
  const listeners =
    matchMediaListeners.get('(prefers-color-scheme: dark)') ?? [];

  listeners.forEach((listener) => listener({ matches }));
};

const themeAttributes: string[] = [];

const originalLocalStorage = Object.getOwnPropertyDescriptor(
  globalThis,
  'localStorage',
);
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const originalDocument = Object.getOwnPropertyDescriptor(
  globalThis,
  'document',
);

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: new MemoryStorage(),
});

Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    innerWidth: 1200,
    matchMedia,
  },
});

Object.defineProperty(globalThis, 'document', {
  configurable: true,
  value: {
    documentElement: {
      setAttribute: (_name: string, value: string) => {
        themeAttributes.push(value);
      },
    },
  },
});

afterAll(() => {
  if (originalLocalStorage) {
    Object.defineProperty(globalThis, 'localStorage', originalLocalStorage);
  }
  if (originalWindow) {
    Object.defineProperty(globalThis, 'window', originalWindow);
  }
  if (originalDocument) {
    Object.defineProperty(globalThis, 'document', originalDocument);
  }
});

const resetStore = (): void => {
  localStorage.clear();
  themeAttributes.length = 0;
  useUiStore.setState({
    previewPaneWidth: 380,
    theme: 'light',
  });
};

describe('useUiStore', () => {
  beforeEach(() => {
    resetStore();
  });

  test('starts with the light theme when nothing is stored', () => {
    expect(useUiStore.getState().theme).toBe('light');
  });

  test('setTheme switches to dark and persists it', () => {
    useUiStore.getState().setTheme('dark');

    expect(useUiStore.getState().theme).toBe('dark');
    expect(localStorage.getItem('we-theme')).toBe('dark');
  });

  test('setTheme applies the theme to the document element', () => {
    useUiStore.getState().setTheme('dark');

    expect(themeAttributes.at(-1)).toBe('dark');
  });

  test('toggleTheme flips from light to dark', () => {
    useUiStore.getState().toggleTheme();

    expect(useUiStore.getState().theme).toBe('dark');
  });

  test('toggleTheme flips from dark back to light', () => {
    useUiStore.getState().setTheme('dark');
    useUiStore.getState().toggleTheme();

    expect(useUiStore.getState().theme).toBe('light');
  });

  test('system color-scheme changes are ignored once a theme is stored', () => {
    useUiStore.getState().setTheme('light');

    emitColorSchemeChange(true);

    expect(useUiStore.getState().theme).toBe('light');
  });

  test('starts with the default preview pane width', () => {
    expect(useUiStore.getState().previewPaneWidth).toBe(380);
  });

  test('setPreviewPaneWidth stores a clamped width', () => {
    useUiStore.getState().setPreviewPaneWidth(500);

    expect(useUiStore.getState().previewPaneWidth).toBe(500);
    expect(localStorage.getItem('we-preview-pane-width')).toBe('500');
  });

  test('setPreviewPaneWidth clamps below the minimum', () => {
    useUiStore.getState().setPreviewPaneWidth(10);

    expect(useUiStore.getState().previewPaneWidth).toBe(PREVIEW_PANE_MIN_WIDTH);
  });

  test('setPreviewPaneWidth clamps above the maximum', () => {
    useUiStore.getState().setPreviewPaneWidth(10000);

    expect(useUiStore.getState().previewPaneWidth).toBe(
      getMaxPreviewPaneWidth(),
    );
  });

  test('clampPreviewPaneWidth respects the viewport ratio cap', () => {
    expect(getMaxPreviewPaneWidth()).toBe(
      Math.min(
        1200 * PREVIEW_PANE_MAX_WIDTH_VIEWPORT_RATIO,
        PREVIEW_PANE_MAX_WIDTH_CAP,
      ),
    );
  });

  test('clampPreviewPaneWidth never returns a value below the minimum', () => {
    expect(clampPreviewPaneWidth(0)).toBe(PREVIEW_PANE_MIN_WIDTH);
  });

  test('clampPreviewPaneWidth never returns a value above the maximum', () => {
    expect(clampPreviewPaneWidth(Number.MAX_SAFE_INTEGER)).toBe(
      getMaxPreviewPaneWidth(),
    );
  });
});

describe('initUiStore', () => {
  beforeEach(() => {
    resetStore();
  });

  test('applies the initial theme to the document element', () => {
    initUiStore();

    expect(themeAttributes.at(-1)).toBe('light');
  });

  test('calling it again is a no-op guarded by the initialized flag', () => {
    initUiStore();
    themeAttributes.length = 0;

    initUiStore();

    expect(themeAttributes.length).toBe(0);
  });

  test('a system color-scheme change updates the theme when nothing is stored', () => {
    emitColorSchemeChange(true);

    expect(useUiStore.getState().theme).toBe('dark');
    expect(themeAttributes.at(-1)).toBe('dark');
  });

  test('a system color-scheme change is ignored once a theme is explicitly stored', () => {
    useUiStore.getState().setTheme('light');
    themeAttributes.length = 0;

    emitColorSchemeChange(true);

    expect(useUiStore.getState().theme).toBe('light');
    expect(themeAttributes.length).toBe(0);
  });
});
