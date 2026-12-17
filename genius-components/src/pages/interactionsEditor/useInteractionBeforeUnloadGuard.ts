import { useEffect } from 'react';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';

export const useInteractionBeforeUnloadGuard = (): void => {
  const dirty = useInteractionEditorStore((state) => state.dirty);

  useEffect(() => {
    if (!dirty) return undefined;

    const onBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', onBeforeUnload);

    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
};
