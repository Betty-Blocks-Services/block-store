import { useEffect } from 'react';

import { useEditorStore } from '@/stores/editorStore';

export const useBeforeUnloadGuard = (): void => {
  const dirty = useEditorStore((state) => state.dirty);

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
