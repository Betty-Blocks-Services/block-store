import { create, type StoreApi, type UseBoundStore } from 'zustand';

import {
  createInteraction,
  listInteractions,
  updateInteraction,
} from '@/lib/api';
import type { Interaction } from '@/shared';

interface InteractionState {
  create: (name: string) => Promise<Interaction | undefined>;
  hasLoaded: boolean;
  interactions: Interaction[];
  isLoading: boolean;
  load: () => Promise<void>;
  update: (name: string, draft: Interaction) => Promise<boolean>;
}

export interface InteractionApi {
  createInteraction: typeof createInteraction;
  listInteractions: typeof listInteractions;
  updateInteraction: typeof updateInteraction;
}

const DEFAULT_INTERACTION_API: InteractionApi = {
  createInteraction,
  listInteractions,
  updateInteraction,
};

export const createInteractionStore = (
  api: InteractionApi = DEFAULT_INTERACTION_API,
): UseBoundStore<StoreApi<InteractionState>> =>
  create<InteractionState>((set) => ({
    hasLoaded: false,
    interactions: [],
    isLoading: false,

    load: async () => {
      set({ isLoading: true });

      try {
        const interactions = await api.listInteractions();

        set({ hasLoaded: true, interactions, isLoading: false });
      } catch (error) {
        console.error('Failed to load interactions', error);
        set({ hasLoaded: true, isLoading: false });
      }
    },

    create: async (name) => {
      const interaction = await api.createInteraction(name);

      if (interaction) {
        set((state) => ({
          interactions: [...state.interactions, interaction],
        }));
      }

      return interaction;
    },

    update: async (name, draft) => {
      const isSuccessful = await api.updateInteraction(name, draft);

      if (isSuccessful) {
        set((state) => ({
          interactions: state.interactions.map((interaction) =>
            interaction.name === name ? structuredClone(draft) : interaction,
          ),
        }));
      }

      return isSuccessful;
    },
  }));

export const useInteractionStore = createInteractionStore();
