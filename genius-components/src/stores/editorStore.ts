import { create } from 'zustand';

import {
  computeRevertedFieldValue,
  TAB_FIELDS,
  type EditorTab,
  type RevertTarget,
} from '@/lib/changes';
import {
  cancelPendingFieldWrites,
  flushPendingFieldWrites,
} from '@/lib/fields';
import { useWidgetStore } from './widgetStore';
import type { Widget } from '@/shared';

interface EditorState {
  discard: () => void;
  dirty: boolean;
  draft: Widget | null;
  pristine: Widget | null;
  revertGroup: (tab: EditorTab) => void;
  revertTarget: (target: RevertTarget) => void;
  save: () => Promise<boolean>;
  select: (name: string) => void;
  selectedName: string | null;
  setDraft: (patch: Partial<Widget>) => void;
  setDraftField: <Key extends keyof Widget>(
    key: Key,
    value: Widget[Key],
  ) => void;
  switchCount: number;
}

const cloneWidget = (widget: Widget): Widget => structuredClone(widget);

const getPatchKeys = (patch: Partial<Widget>): (keyof Widget)[] =>
  Object.keys(patch) as (keyof Widget)[];

export const useEditorStore = create<EditorState>((set, get) => {
  let dirtyFieldKeys = new Set<keyof Widget>();

  const applyPatch = (
    patch: Partial<Widget>,
    draft: Widget,
    pristine: Widget | null,
  ): boolean => {
    if (!pristine) return true;

    getPatchKeys(patch).forEach((key) => {
      if (draft[key] === pristine[key]) {
        dirtyFieldKeys.delete(key);
        return;
      }

      dirtyFieldKeys.add(key);
    });

    return dirtyFieldKeys.size > 0;
  };

  return {
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,

    select: (name) => {
      const widget = useWidgetStore
        .getState()
        .widgets.find((candidate) => candidate.name === name);

      if (!widget) return;

      cancelPendingFieldWrites();

      dirtyFieldKeys = new Set();

      set((state) => ({
        dirty: false,
        draft: cloneWidget(widget),
        pristine: cloneWidget(widget),
        selectedName: name,
        switchCount: state.switchCount + 1,
      }));
    },

    setDraft: (patch) => {
      set((state) => {
        if (!state.draft) return state;

        const draft = { ...state.draft, ...patch };
        const dirty = applyPatch(patch, draft, state.pristine);

        return { dirty, draft };
      });
    },

    setDraftField: (key, value) => {
      get().setDraft({ [key]: value } as Partial<Widget>);
    },

    save: async () => {
      flushPendingFieldWrites();

      const { draft, selectedName } = get();

      if (!draft || !selectedName) return false;

      const saved = await useWidgetStore.getState().update(selectedName, draft);

      if (!saved) return false;

      dirtyFieldKeys = new Set();

      set({
        dirty: false,
        draft: cloneWidget(saved),
        pristine: cloneWidget(saved),
        selectedName: saved.name,
      });

      return true;
    },

    discard: () => {
      cancelPendingFieldWrites();

      dirtyFieldKeys = new Set();

      set((state) => ({
        dirty: false,
        draft: state.pristine ? cloneWidget(state.pristine) : null,
      }));
    },

    revertGroup: (tab) => {
      const { pristine } = get();
      if (!pristine) return;

      const patch = Object.fromEntries(
        TAB_FIELDS[tab].map((fieldKey) => [fieldKey, pristine[fieldKey]]),
      ) as Partial<Widget>;

      get().setDraft(patch);
    },

    revertTarget: (target) => {
      const { draft, pristine } = get();
      if (!draft || !pristine) return;

      if (target.kind === 'field') {
        get().setDraftField(target.fieldKey, pristine[target.fieldKey]);
        return;
      }

      const nextValue = computeRevertedFieldValue(pristine, draft, target);
      if (nextValue === undefined) return;

      const isUnsetPristineFullyReverted =
        target.kind === 'code-hunk' &&
        pristine[target.fieldKey] === undefined &&
        nextValue === '';

      get().setDraftField(
        target.fieldKey,
        (isUnsetPristineFullyReverted
          ? undefined
          : nextValue) as Widget[typeof target.fieldKey],
      );
    },
  };
});
