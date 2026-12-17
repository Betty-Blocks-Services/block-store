import { useCallback, useMemo } from 'react';

import type { PreviewSource } from '@/stores/editorUiStore';
import { usePlaygroundStore, type PopoutMode } from '@/stores/playgroundStore';
import { useUiStore } from '@/stores/uiStore';
import type { Widget } from '@/shared';
import { useFallbackPopoutWindow } from './useFallbackPopoutWindow';
import type { PopoutPreviewState } from '@/lib/popout';

export interface UsePlaygroundPopoutOptions {
  pageVariableDefaults: Record<string, unknown>;
  previewDraft: Widget | null;
  previewSource: PreviewSource;
  previewWidgets: Widget[];
}

export interface UsePlaygroundPopoutResult {
  closePopout: () => void;
  openPopout: () => boolean;
  popoutMode: PopoutMode | null;
}

export const usePlaygroundPopout = ({
  pageVariableDefaults,
  previewDraft,
  previewSource,
  previewWidgets,
}: UsePlaygroundPopoutOptions): UsePlaygroundPopoutResult => {
  const popoutMode = usePlaygroundStore((state) => state.popoutMode);
  const setPopoutMode = usePlaygroundStore((state) => state.setPopoutMode);
  const envMode = usePlaygroundStore((state) => state.envMode);
  const pageVariableValues = usePlaygroundStore(
    (state) => state.pageVariableValues,
  );
  const testOptions = usePlaygroundStore((state) => state.testOptions);
  const theme = useUiStore((state) => state.theme);

  const fallbackState: PopoutPreviewState = useMemo(
    () => ({
      envMode,
      pageVariableDefaults,
      pageVariableValues,
      previewDraft,
      previewSource,
      previewWidgets,
      testOptions,
      theme,
    }),
    [
      envMode,
      pageVariableDefaults,
      pageVariableValues,
      previewDraft,
      previewSource,
      previewWidgets,
      testOptions,
      theme,
    ],
  );

  const handleClosed = useCallback(() => {
    setPopoutMode(null);
  }, [setPopoutMode]);

  const { closeFallbackWindow, openFallbackWindow } = useFallbackPopoutWindow(
    fallbackState,
    handleClosed,
  );

  const openPopout = useCallback(() => {
    const opened = openFallbackWindow();
    if (opened) setPopoutMode('window');
    return opened;
  }, [openFallbackWindow, setPopoutMode]);

  const closePopout = useCallback(() => {
    if (popoutMode === 'window') {
      closeFallbackWindow();
      setPopoutMode(null);
    }
  }, [closeFallbackWindow, popoutMode, setPopoutMode]);

  return { closePopout, openPopout, popoutMode };
};
