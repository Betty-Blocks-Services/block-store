import { useEffect } from 'react';

import { usePaletteStore } from '@/stores/paletteStore';

export const useCommandPaletteShortcut = (): void => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const isModifierPressed = event.metaKey || event.ctrlKey;

      if (
        isModifierPressed &&
        event.shiftKey &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        usePaletteStore.getState().open('action');
        return;
      }

      if (isModifierPressed && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        usePaletteStore.getState().open('search');
        return;
      }

      if (event.key === 'Escape' && usePaletteStore.getState().mode) {
        usePaletteStore.getState().close();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
};
