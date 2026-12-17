import { create } from 'zustand';

export interface GuardedActionRequest {
  action: () => void;
  isDirty: boolean;
  onCancel?: () => void;
}

interface NavigationGuardState {
  cancelPendingAction: () => void;
  onCancel: (() => void) | null;
  pendingAction: (() => void) | null;
  requestGuardedAction: (request: GuardedActionRequest) => void;
  resolvePendingAction: () => void;
}

export const useNavigationGuardStore = create<NavigationGuardState>((set) => ({
  onCancel: null,
  pendingAction: null,

  requestGuardedAction: ({ action, isDirty, onCancel }) => {
    if (!isDirty) {
      action();
      return;
    }

    set({ onCancel: onCancel ?? null, pendingAction: action });
  },

  resolvePendingAction: () => set({ onCancel: null, pendingAction: null }),

  cancelPendingAction: () => {
    useNavigationGuardStore.getState().onCancel?.();
    set({ onCancel: null, pendingAction: null });
  },
}));
