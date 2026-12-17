import { create } from 'zustand';

import {
  cancelPendingFieldWrites,
  flushPendingFieldWrites,
} from '@/lib/fields';
import { isInteractionDirty } from './interactionEditorLogic';
import {
  computeDetailFieldRevertPatch,
  computeGroupRevertPatch,
  revertOptionByName,
  type InteractionRevertGroupId,
  type InteractionRevertTarget,
} from './interactionRevert';
import { useInteractionStore } from './interactionStore';
import type { Interaction } from '@/shared';

interface InteractionEditorState {
  discard: () => void;
  dirty: boolean;
  draft: Interaction | null;
  pristine: Interaction | null;
  revertGroup: (groupId: InteractionRevertGroupId) => void;
  revertItem: (target: InteractionRevertTarget) => void;
  save: () => Promise<boolean>;
  select: (name: string) => void;
  selectedName: string | null;
  setDraft: (patch: Partial<Interaction>) => void;
  setDraftField: <Key extends keyof Interaction>(
    key: Key,
    value: Interaction[Key],
  ) => void;
}

const cloneInteraction = (interaction: Interaction): Interaction =>
  structuredClone(interaction);

export const useInteractionEditorStore = create<InteractionEditorState>(
  (set, get) => ({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,

    select: (name) => {
      const interaction = useInteractionStore
        .getState()
        .interactions.find((candidate) => candidate.name === name);

      if (!interaction) return;

      cancelPendingFieldWrites();

      set({
        dirty: false,
        draft: cloneInteraction(interaction),
        pristine: cloneInteraction(interaction),
        selectedName: name,
      });
    },

    setDraft: (patch) => {
      set((state) => {
        if (!state.draft) return state;

        const draft = { ...state.draft, ...patch };

        return { dirty: isInteractionDirty(draft, state.pristine), draft };
      });
    },

    setDraftField: (key, value) => {
      get().setDraft({ [key]: value } as Partial<Interaction>);
    },

    save: async () => {
      flushPendingFieldWrites();

      const { draft, selectedName } = get();

      if (!draft || !selectedName) return false;

      const isSuccessful = await useInteractionStore
        .getState()
        .update(selectedName, draft);

      if (isSuccessful) {
        set({
          dirty: false,
          pristine: cloneInteraction(draft),
          selectedName: draft.name,
        });
      }

      return isSuccessful;
    },

    discard: () => {
      cancelPendingFieldWrites();

      set((state) => ({
        dirty: false,
        draft: state.pristine ? cloneInteraction(state.pristine) : null,
      }));
    },

    revertGroup: (groupId) => {
      const { pristine } = get();
      if (!pristine) return;

      get().setDraft(computeGroupRevertPatch(groupId, pristine));
    },

    revertItem: (target) => {
      const { draft, pristine } = get();
      if (!draft || !pristine) return;

      if (target.group === 'details') {
        get().setDraft(computeDetailFieldRevertPatch(target.field, pristine));
        return;
      }

      if (target.group === 'function') {
        get().setDraftField('function', pristine.function);
        return;
      }

      get().setDraft({
        options: revertOptionByName(
          pristine.options,
          draft.options,
          target.name,
        ),
      });
    },
  }),
);
