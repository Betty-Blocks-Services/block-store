import { useEffect } from 'react';
import { useBlocker } from 'react-router';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useNavigationGuardStore } from '@/stores/navigationGuardStore';

const INTERACTION_EDITOR_NAME_PATTERN = /^\/interaction-editor\/([^/]+)/;

const getInteractionIdentity = (pathname: string): string | null => {
  const match = pathname.match(INTERACTION_EDITOR_NAME_PATTERN);

  return match ? match[1] : null;
};

export const useInteractionRouteNavigationGuard = (): void => {
  const dirty = useInteractionEditorStore((state) => state.dirty);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (!dirty) return false;

    const currentInteraction = getInteractionIdentity(currentLocation.pathname);
    const nextInteraction = getInteractionIdentity(nextLocation.pathname);

    if (currentInteraction !== null && currentInteraction === nextInteraction) {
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
