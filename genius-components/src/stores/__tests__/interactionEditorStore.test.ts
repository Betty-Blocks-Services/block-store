import { beforeEach, describe, expect, test } from 'bun:test';

import { registerPendingFieldWrite } from '@/lib/fields';
import type { Interaction } from '@/shared';
import { useInteractionEditorStore } from '../interactionEditorStore';
import { useInteractionStore } from '../interactionStore';

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [
    { option: 'pageAction', type: 'mutationFunction' },
    { option: 'input', type: 'mutationVariables' },
  ],
  description: 'Runs an action',
  function: '(mutation, input) => mutation({ variables: { input } })',
  label: 'Run Action',
  name: 'runAction',
  options: [
    {
      info: 'The page action that needs to be executed',
      label: 'Page action',
      meta: { type: 'PageAction', validations: { required: true } },
      name: 'pageAction',
    },
    {
      configuration: {
        dependsOn: [{ action: 'CLEAR', option: 'pageAction' }],
      },
      info: 'The input variables passed to the page action',
      label: 'Input Variables',
      meta: { source: 'pageAction', type: 'InputVariableMap' },
      name: 'input',
    },
    {
      configuration: {
        dependsOn: [{ action: 'CLEAR', option: 'pageAction' }],
      },
      info: 'The variable returned from the action',
      label: 'Variable returned from the action',
      meta: { source: 'pageAction', type: 'ActionResponse' },
      name: 'response',
    },
  ],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

const seedInteraction = (interaction: Interaction): void => {
  useInteractionStore.setState({ interactions: [interaction] });
};

beforeEach(() => {
  useInteractionStore.setState({ interactions: [], update: async () => false });
  useInteractionEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
  });
});

describe('useInteractionEditorStore dirty tracking', () => {
  test('selecting an interaction starts clean', () => {
    seedInteraction(buildInteraction());

    useInteractionEditorStore.getState().select('runAction');

    expect(useInteractionEditorStore.getState().dirty).toBe(false);
  });

  test('editing a top-level field marks the draft dirty', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');

    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Changed');

    expect(useInteractionEditorStore.getState().dirty).toBe(true);
  });

  test('editing a field back to its pristine value clears dirty', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');

    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Changed');
    expect(useInteractionEditorStore.getState().dirty).toBe(true);

    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Runs an action');

    expect(useInteractionEditorStore.getState().dirty).toBe(false);
  });

  test('discard resets the draft to pristine and clears dirty', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Changed');

    useInteractionEditorStore.getState().discard();

    expect(useInteractionEditorStore.getState().dirty).toBe(false);
    expect(useInteractionEditorStore.getState().draft?.description).toBe(
      'Runs an action',
    );
  });

  test('a successful save clears dirty and rebases pristine on the saved draft', async () => {
    seedInteraction(buildInteraction());
    useInteractionStore.setState({ update: async () => true });
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Changed');

    await useInteractionEditorStore.getState().save();

    expect(useInteractionEditorStore.getState().dirty).toBe(false);
    expect(useInteractionEditorStore.getState().pristine?.description).toBe(
      'Changed',
    );
  });

  test('a failed save leaves the draft dirty and pristine untouched', async () => {
    seedInteraction(buildInteraction());
    useInteractionStore.setState({ update: async () => false });
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Changed');

    const isSuccessful = await useInteractionEditorStore.getState().save();

    expect(isSuccessful).toBe(false);
    expect(useInteractionEditorStore.getState().dirty).toBe(true);
    expect(useInteractionEditorStore.getState().pristine?.description).toBe(
      'Runs an action',
    );
  });

  test('saving with no edits produces a draft structurally identical to pristine', () => {
    const original = buildInteraction();
    seedInteraction(original);
    useInteractionEditorStore.getState().select('runAction');

    const { draft } = useInteractionEditorStore.getState();

    expect(draft).toEqual(original);
    expect(useInteractionEditorStore.getState().dirty).toBe(false);
  });

  test('patching one option field preserves sibling nested fields on other options', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    const { draft } = useInteractionEditorStore.getState();

    if (!draft) throw new Error('expected draft to be set');

    const patchedOptions = draft.options.map((option) =>
      option.name === 'pageAction'
        ? { ...option, label: 'Page action (renamed)' }
        : option,
    );

    useInteractionEditorStore
      .getState()
      .setDraftField('options', patchedOptions);

    const { draft: nextDraft } = useInteractionEditorStore.getState();
    const input = nextDraft?.options.find((option) => option.name === 'input');
    const response = nextDraft?.options.find(
      (option) => option.name === 'response',
    );

    expect(input?.meta.source).toBe('pageAction');
    expect(input?.configuration?.dependsOn).toEqual([
      { action: 'CLEAR', option: 'pageAction' },
    ]);
    expect(response?.meta.source).toBe('pageAction');
    expect(response?.configuration?.dependsOn).toEqual([
      { action: 'CLEAR', option: 'pageAction' },
    ]);
    expect(useInteractionEditorStore.getState().dirty).toBe(true);

    const { pristine } = useInteractionEditorStore.getState();
    if (!pristine) throw new Error('expected pristine to be set');

    useInteractionEditorStore
      .getState()
      .setDraftField('options', pristine.options);

    expect(useInteractionEditorStore.getState().dirty).toBe(false);
  });
});

describe('useInteractionEditorStore revert', () => {
  test('revertGroup("details") reverts label and description, leaving another dirty group untouched', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore.getState().setDraftField('label', 'Changed');
    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Changed too');
    useInteractionEditorStore.getState().setDraftField('function', '(x) => x');

    useInteractionEditorStore.getState().revertGroup('details');

    const { draft } = useInteractionEditorStore.getState();
    expect(draft?.label).toBe('Run Action');
    expect(draft?.description).toBe('Runs an action');
    expect(draft?.function).toBe('(x) => x');
    expect(useInteractionEditorStore.getState().dirty).toBe(true);
  });

  test('revertGroup("function") restores the pristine function body', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore
      .getState()
      .setDraftField('function', '(x) => x * 2');

    useInteractionEditorStore.getState().revertGroup('function');

    expect(useInteractionEditorStore.getState().draft?.function).toBe(
      '(mutation, input) => mutation({ variables: { input } })',
    );
    expect(useInteractionEditorStore.getState().dirty).toBe(false);
  });

  test('revertGroup is a no-op when nothing is selected', () => {
    useInteractionEditorStore.getState().revertGroup('details');

    expect(useInteractionEditorStore.getState().draft).toBeNull();
  });

  test('revertItem({group: "details"}) reverts only the targeted field', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore.getState().setDraftField('label', 'Changed');
    useInteractionEditorStore
      .getState()
      .setDraftField('description', 'Changed too');

    useInteractionEditorStore
      .getState()
      .revertItem({ field: 'label', group: 'details' });

    const { draft } = useInteractionEditorStore.getState();
    expect(draft?.label).toBe('Run Action');
    expect(draft?.description).toBe('Changed too');
    expect(useInteractionEditorStore.getState().dirty).toBe(true);
  });

  test('revertItem({field: "index", group: "details"}) reverts only the index field', () => {
    seedInteraction(buildInteraction({ index: 2 }));
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore.getState().setDraftField('index', 9);
    useInteractionEditorStore.getState().setDraftField('label', 'Changed');

    useInteractionEditorStore
      .getState()
      .revertItem({ field: 'index', group: 'details' });

    const { draft } = useInteractionEditorStore.getState();
    expect(draft?.index).toBe(2);
    expect(draft?.label).toBe('Changed');
    expect(useInteractionEditorStore.getState().dirty).toBe(true);
  });

  test('revertItem({group: "function"}) restores the pristine function body', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    useInteractionEditorStore
      .getState()
      .setDraftField('function', '(x) => x * 2');

    useInteractionEditorStore.getState().revertItem({ group: 'function' });

    expect(useInteractionEditorStore.getState().draft?.function).toBe(
      '(mutation, input) => mutation({ variables: { input } })',
    );
  });

  test('revertItem({group: "options"}) removes an added option', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    const { draft } = useInteractionEditorStore.getState();
    if (!draft) throw new Error('expected draft to be set');

    useInteractionEditorStore.getState().setDraft({
      options: [
        ...draft.options,
        { info: '', label: '', meta: { type: '' }, name: 'newOption' },
      ],
    });

    useInteractionEditorStore
      .getState()
      .revertItem({ group: 'options', name: 'newOption' });

    expect(
      useInteractionEditorStore
        .getState()
        .draft?.options.some((option) => option.name === 'newOption'),
    ).toBe(false);
    expect(useInteractionEditorStore.getState().dirty).toBe(false);
  });

  test('revertItem({group: "options"}) restores a removed option at its original index', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    const { draft, pristine } = useInteractionEditorStore.getState();
    if (!draft || !pristine) throw new Error('expected draft/pristine set');

    useInteractionEditorStore.getState().setDraft({
      options: draft.options.filter((option) => option.name !== 'input'),
    });

    useInteractionEditorStore
      .getState()
      .revertItem({ group: 'options', name: 'input' });

    const { draft: nextDraft } = useInteractionEditorStore.getState();
    expect(nextDraft?.options.map((option) => option.name)).toEqual(
      pristine.options.map((option) => option.name),
    );
  });

  test('revertGroup("arguments") restores the whole pristine arguments array (no per-item argument revert)', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');
    const { pristine } = useInteractionEditorStore.getState();
    if (!pristine) throw new Error('expected pristine to be set');

    useInteractionEditorStore.getState().setDraft({
      arguments: [
        ...pristine.arguments.slice(0, -1),
        { option: 'changed', type: 'changed' },
      ],
    });
    expect(useInteractionEditorStore.getState().dirty).toBe(true);

    useInteractionEditorStore.getState().revertGroup('arguments');

    expect(useInteractionEditorStore.getState().draft?.arguments).toEqual(
      pristine.arguments,
    );
    expect(useInteractionEditorStore.getState().dirty).toBe(false);
  });

  test('revertItem is a no-op when nothing is selected', () => {
    useInteractionEditorStore.getState().revertItem({ group: 'function' });

    expect(useInteractionEditorStore.getState().draft).toBeNull();
  });
});

describe('useInteractionEditorStore pending field write integration', () => {
  test('save flushes pending field writes before reading the draft (keyboard save with no blur)', async () => {
    seedInteraction(buildInteraction());
    useInteractionStore.setState({ update: async () => true });
    useInteractionEditorStore.getState().select('runAction');

    const unregister = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        useInteractionEditorStore
          .getState()
          .setDraftField('label', 'Just typed');
      },
    });

    await useInteractionEditorStore.getState().save();

    unregister();

    expect(useInteractionEditorStore.getState().pristine?.label).toBe(
      'Just typed',
    );
  });

  test('discard cancels pending field writes so a stale write cannot land afterwards', () => {
    seedInteraction(buildInteraction());
    useInteractionEditorStore.getState().select('runAction');

    let cancelled = 0;
    const unregister = registerPendingFieldWrite({
      cancel: () => {
        cancelled += 1;
      },
      flush: () => {
        useInteractionEditorStore
          .getState()
          .setDraftField('label', 'Should not land');
      },
    });

    useInteractionEditorStore.getState().discard();
    unregister();

    expect(cancelled).toBe(1);
    expect(useInteractionEditorStore.getState().draft?.label).toBe(
      'Run Action',
    );
  });

  test('selecting a different interaction cancels pending field writes from the previous one', () => {
    seedInteraction(buildInteraction({ name: 'runAction' }));
    useInteractionEditorStore.getState().select('runAction');

    let cancelled = 0;
    const unregister = registerPendingFieldWrite({
      cancel: () => {
        cancelled += 1;
      },
      flush: () => {},
    });

    seedInteraction(buildInteraction({ label: 'Other', name: 'otherAction' }));
    useInteractionEditorStore.getState().select('otherAction');
    unregister();

    expect(cancelled).toBe(1);
  });
});
