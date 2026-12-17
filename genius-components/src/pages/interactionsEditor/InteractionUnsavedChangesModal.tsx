import type { ReactElement } from 'react';

import { isReadonly } from '@/lib/api';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useNavigationGuardStore } from '@/stores/navigationGuardStore';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@/ui';

export const InteractionUnsavedChangesModal = (): ReactElement => {
  const pendingAction = useNavigationGuardStore((state) => state.pendingAction);
  const cancelPendingAction = useNavigationGuardStore(
    (state) => state.cancelPendingAction,
  );
  const resolvePendingAction = useNavigationGuardStore(
    (state) => state.resolvePendingAction,
  );

  const handleSave = async (): Promise<void> => {
    const isSuccessful = await useInteractionEditorStore.getState().save();

    if (!isSuccessful) return;

    pendingAction?.();
    resolvePendingAction();
  };

  const handleDiscard = (): void => {
    useInteractionEditorStore.getState().discard();
    pendingAction?.();
    resolvePendingAction();
  };

  return (
    <Dialog onClose={cancelPendingAction} open={pendingAction !== null}>
      <DialogTitle>Unsaved changes</DialogTitle>
      <DialogContent>
        This interaction has unsaved changes. Save them before continuing, or
        discard them.
      </DialogContent>
      <DialogActions>
        <Button onClick={cancelPendingAction}>Cancel</Button>
        <Button onClick={handleDiscard}>Discard</Button>
        <Button disabled={isReadonly} onClick={handleSave} variant="primary">
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};
