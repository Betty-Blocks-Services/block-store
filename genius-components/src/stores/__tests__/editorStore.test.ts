import { beforeEach, describe, expect, test } from 'bun:test';

import { registerPendingFieldWrite } from '@/lib/fields';
import type { Widget } from '@/shared';
import { useEditorStore } from '../editorStore';
import { useWidgetStore } from '../widgetStore';

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: 'A widget',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'widget-a',
  optionsCategories: '[]',
  pagevariables: '[]',
  params: '[]',
  triggers: '[]',
  type: 'widget',
  ...overrides,
});

const seedWidget = (widget: Widget): void => {
  useWidgetStore.setState({ widgets: [widget] });
};

beforeEach(() => {
  useWidgetStore.setState({ widgets: [], update: async () => null });
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
});

describe('useEditorStore dirty tracking', () => {
  test('selecting a widget starts clean', () => {
    seedWidget(buildWidget());

    useEditorStore.getState().select('widget-a');

    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('editing a field marks the draft dirty', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');

    useEditorStore.getState().setDraftField('description', 'Changed');

    expect(useEditorStore.getState().dirty).toBe(true);
  });

  test('editing a field back to its pristine value clears dirty', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');

    useEditorStore.getState().setDraftField('description', 'Changed');
    expect(useEditorStore.getState().dirty).toBe(true);

    useEditorStore.getState().setDraftField('description', 'A widget');

    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('reverting one dirty field keeps dirty true while another field is still changed', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');

    useEditorStore.getState().setDraftField('description', 'Changed');
    useEditorStore.getState().setDraftField('jsx', '<span />');
    expect(useEditorStore.getState().dirty).toBe(true);

    useEditorStore.getState().setDraftField('description', 'A widget');

    expect(useEditorStore.getState().dirty).toBe(true);
    expect(useEditorStore.getState().draft?.jsx).toBe('<span />');
  });

  test('discard resets the draft to pristine and clears dirty', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('description', 'Changed');

    useEditorStore.getState().discard();

    expect(useEditorStore.getState().dirty).toBe(false);
    expect(useEditorStore.getState().draft?.description).toBe('A widget');
  });

  test('a successful save clears dirty and rebases pristine on the saved draft', async () => {
    seedWidget(buildWidget());
    useWidgetStore.setState({
      update: async (name, draft) => structuredClone(draft),
    });
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('description', 'Changed');

    await useEditorStore.getState().save();

    expect(useEditorStore.getState().dirty).toBe(false);
    expect(useEditorStore.getState().pristine?.description).toBe('Changed');

    useEditorStore.getState().setDraftField('description', 'Changed again');
    expect(useEditorStore.getState().dirty).toBe(true);

    useEditorStore.getState().setDraftField('description', 'Changed');
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('save adopts the server round-trip as the new draft and pristine', async () => {
    seedWidget(buildWidget());
    useWidgetStore.setState({
      update: async (name, draft) => ({ ...draft, jsx: '<div formatted />' }),
    });
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('jsx', '<div   unformatted/>');

    await useEditorStore.getState().save();

    expect(useEditorStore.getState().draft?.jsx).toBe('<div formatted />');
    expect(useEditorStore.getState().pristine?.jsx).toBe('<div formatted />');
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('a failed save leaves the draft dirty and pristine untouched', async () => {
    seedWidget(buildWidget());
    useWidgetStore.setState({ update: async () => null });
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('description', 'Changed');

    const isSuccessful = await useEditorStore.getState().save();

    expect(isSuccessful).toBe(false);
    expect(useEditorStore.getState().dirty).toBe(true);
    expect(useEditorStore.getState().pristine?.description).toBe('A widget');
  });

  test('revertTarget reverting the only dirty field clears dirty', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('description', 'Changed');
    expect(useEditorStore.getState().dirty).toBe(true);

    useEditorStore
      .getState()
      .revertTarget({ fieldKey: 'description', kind: 'field' });

    expect(useEditorStore.getState().dirty).toBe(false);
    expect(useEditorStore.getState().draft?.description).toBe('A widget');
  });

  test('revertGroup reverting one group keeps dirty true while a field in another group is still changed', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('description', 'Changed');
    useEditorStore.getState().setDraftField('jsx', '<span />');
    expect(useEditorStore.getState().dirty).toBe(true);

    useEditorStore.getState().revertGroup('metadata');

    expect(useEditorStore.getState().draft?.description).toBe('A widget');
    expect(useEditorStore.getState().draft?.jsx).toBe('<span />');
    expect(useEditorStore.getState().dirty).toBe(true);
  });

  test('editing again after a discard re-dirties the draft', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('description', 'Changed');

    useEditorStore.getState().discard();
    expect(useEditorStore.getState().dirty).toBe(false);

    useEditorStore.getState().setDraftField('description', 'Changed again');

    expect(useEditorStore.getState().dirty).toBe(true);
  });

  test('selecting a new widget clears stale dirty-field tracking from the previous widget', () => {
    seedWidget(buildWidget({ name: 'widget-a' }));
    useEditorStore.getState().select('widget-a');
    useEditorStore.getState().setDraftField('jsx', '<span />');
    expect(useEditorStore.getState().dirty).toBe(true);

    seedWidget(buildWidget({ description: 'Widget B', name: 'widget-b' }));
    useEditorStore.getState().select('widget-b');
    expect(useEditorStore.getState().dirty).toBe(false);

    useEditorStore.getState().setDraftField('description', 'Widget B changed');
    expect(useEditorStore.getState().dirty).toBe(true);

    useEditorStore.getState().setDraftField('description', 'Widget B');
    expect(useEditorStore.getState().dirty).toBe(false);
  });
});

describe('useEditorStore pending field write integration', () => {
  test('save flushes pending field writes before reading the draft (keyboard save with no blur)', async () => {
    seedWidget(buildWidget());
    useWidgetStore.setState({
      update: async (name, draft) => structuredClone(draft),
    });
    useEditorStore.getState().select('widget-a');

    const unregister = registerPendingFieldWrite({
      cancel: () => {},
      flush: () => {
        useEditorStore.getState().setDraftField('description', 'Just typed');
      },
    });

    await useEditorStore.getState().save();

    unregister();

    expect(useEditorStore.getState().pristine?.description).toBe('Just typed');
  });

  test('discard cancels pending field writes so a stale write cannot land afterwards', () => {
    seedWidget(buildWidget());
    useEditorStore.getState().select('widget-a');

    let cancelled = 0;
    const unregister = registerPendingFieldWrite({
      cancel: () => {
        cancelled += 1;
      },
      flush: () => {
        useEditorStore
          .getState()
          .setDraftField('description', 'Should not land');
      },
    });

    useEditorStore.getState().discard();
    unregister();

    expect(cancelled).toBe(1);
    expect(useEditorStore.getState().draft?.description).toBe('A widget');
  });

  test('selecting a different widget cancels pending field writes from the previous one', () => {
    seedWidget(buildWidget({ name: 'widget-a' }));
    useEditorStore.getState().select('widget-a');

    let cancelled = 0;
    const unregister = registerPendingFieldWrite({
      cancel: () => {
        cancelled += 1;
      },
      flush: () => {},
    });

    seedWidget(buildWidget({ description: 'Widget B', name: 'widget-b' }));
    useEditorStore.getState().select('widget-b');
    unregister();

    expect(cancelled).toBe(1);
  });
});
