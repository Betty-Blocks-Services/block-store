import { useEffect } from 'react';
import { useBlocker } from 'react-router';

import { useEditorStore } from '@/stores/editorStore';
import { useNavigationGuardStore } from '@/stores/navigationGuardStore';

const COMPONENT_EDITOR_NAME_PATTERN = /^\/component-editor\/([^/]+)/;

const getComponentIdentity = (pathname: string): string | null => {
  const match = pathname.match(COMPONENT_EDITOR_NAME_PATTERN);

  return match ? match[1] : null;
};

export const useRouteNavigationGuard = (): void => {
  const dirty = useEditorStore((state) => state.dirty);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (!dirty) return false;

    const currentComponent = getComponentIdentity(currentLocation.pathname);
    const nextComponent = getComponentIdentity(nextLocation.pathname);

    if (currentComponent !== null && currentComponent === nextComponent) {
      return false;
    }

    return currentLocation.pathname !== nextLocation.pathname;
  });

  useEffect(() => {
    if (blocker.state !== 'blocked') return;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => blocker.proceed(),
      isDirty: dirty,
      onCancel: () => blocker.reset(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocker.state]);
};
