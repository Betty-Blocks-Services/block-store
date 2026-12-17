import { useLayoutEffect } from 'react';

import { initPlaygroundSync } from '@/stores/playgroundStore';
import { initUiStore } from '@/stores/uiStore';

export const useAppInit = (): void => {
  useLayoutEffect(() => {
    initUiStore();
    initPlaygroundSync();
  }, []);
};
