import { create, type StoreApi, type UseBoundStore } from 'zustand';

import {
  onDependencyStatusChange,
  type DependencyLoadStatus,
  type DependencyStatusListener,
} from '@/lib/dependencies';

export interface DependencyStatusEntry {
  message?: string;
  status: DependencyLoadStatus;
}

interface DependencyStatusState {
  statuses: Record<string, DependencyStatusEntry>;
}

export const createDependencyStatusStore = (
  subscribe: (
    listener: DependencyStatusListener,
  ) => () => void = onDependencyStatusChange,
): UseBoundStore<StoreApi<DependencyStatusState>> => {
  const store = create<DependencyStatusState>(() => ({
    statuses: {},
  }));

  subscribe(({ message, packageSpec, status }) => {
    store.setState((state) => ({
      statuses: {
        ...state.statuses,
        [packageSpec]: { message, status },
      },
    }));
  });

  return store;
};

export const useDependencyStatusStore = createDependencyStatusStore();
