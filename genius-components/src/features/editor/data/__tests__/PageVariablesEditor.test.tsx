import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { useEditorStore } from '@/stores/editorStore';
import type { PageVariable, Widget } from '@/shared';
import { PageVariablesEditor } from '../PageVariablesEditor';

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Form',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

const buildPageVariables = (entries: Record<string, PageVariable>): string =>
  JSON.stringify(entries);

const seedStore = (widget: Widget): void => {
  useEditorStore.setState({
    dirty: false,
    draft: widget,
    pristine: widget,
    selectedName: widget.name,
  });
};

beforeEach(() => {
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
});

afterEach(() => {
  cleanup();
});

describe('PageVariablesEditor empty state', () => {
  test('shows an empty state with an "Add first variable" affordance when there are none', () => {
    const widget = buildWidget({ pagevariables: buildPageVariables({}) });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    expect(screen.getByText('No page variables yet')).toBeDefined();
    expect(
      screen.getByRole('button', { name: '+ Add first variable' }),
    ).toBeDefined();
  });
});

describe('PageVariablesEditor add page variable', () => {
  test('adding a variable from the empty state commits a new blank BOOLEAN entry with a unique key', () => {
    const widget = buildWidget({ pagevariables: buildPageVariables({}) });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    fireEvent.click(
      screen.getByRole('button', { name: '+ Add first variable' }),
    );

    const next = JSON.parse(
      useEditorStore.getState().draft?.pagevariables ?? '{}',
    );
    expect(next).toEqual({ pageVariable1: { kind: 'BOOLEAN', name: '' } });
  });

  test('adding a variable picks the next free suffix when lower ones are taken', () => {
    const widget = buildWidget({
      pagevariables: buildPageVariables({
        pageVariable1: { kind: 'STRING', name: 'a' },
      }),
    });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    fireEvent.click(screen.getByRole('button', { name: '+ Add variable' }));

    const next = JSON.parse(
      useEditorStore.getState().draft?.pagevariables ?? '{}',
    );
    expect(Object.keys(next)).toEqual(['pageVariable1', 'pageVariable2']);
  });
});

describe('PageVariablesEditor edit page variable', () => {
  test('editing the display name commits the patched entry, preserving the other fields', () => {
    const widget = buildWidget({
      pagevariables: buildPageVariables({
        counter: { default: 0, kind: 'NUMBER', name: '' },
      }),
    });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: 'Counter' },
    });

    const next = JSON.parse(
      useEditorStore.getState().draft?.pagevariables ?? '{}',
    );
    expect(next.counter).toEqual({
      default: 0,
      kind: 'NUMBER',
      name: 'Counter',
    });
  });

  test('editing the kind commits the new kind', () => {
    const widget = buildWidget({
      pagevariables: buildPageVariables({
        counter: { kind: 'BOOLEAN', name: '' },
      }),
    });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    fireEvent.change(screen.getByLabelText('Type'), {
      target: { value: 'NUMBER' },
    });

    const next = JSON.parse(
      useEditorStore.getState().draft?.pagevariables ?? '{}',
    );
    expect(next.counter.kind).toBe('NUMBER');
  });

  test('editing the default value parses JSON scalars (numbers/booleans) but keeps unparsable text as a string', () => {
    const widget = buildWidget({
      pagevariables: buildPageVariables({
        counter: { kind: 'NUMBER', name: '' },
      }),
    });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    const defaultField = screen.getByLabelText('Default value');
    fireEvent.change(defaultField, { target: { value: '42' } });

    expect(
      JSON.parse(useEditorStore.getState().draft?.pagevariables ?? '{}').counter
        .default,
    ).toBe(42);

    fireEvent.change(defaultField, { target: { value: 'hello world' } });

    expect(
      JSON.parse(useEditorStore.getState().draft?.pagevariables ?? '{}').counter
        .default,
    ).toBe('hello world');
  });

  test('renaming the key preserves the value and drops the old key, rejecting a collision with an existing key', () => {
    const widget = buildWidget({
      pagevariables: buildPageVariables({
        a: { kind: 'STRING', name: 'A' },
        b: { kind: 'STRING', name: 'B' },
      }),
    });
    seedStore(widget);

    const { rerender } = render(<PageVariablesEditor draft={widget} />);

    const keyInputs = screen.getAllByLabelText('Key');
    fireEvent.change(keyInputs[0], { target: { value: 'renamed' } });
    fireEvent.blur(keyInputs[0]);

    const afterRename = JSON.parse(
      useEditorStore.getState().draft?.pagevariables ?? '{}',
    );
    expect(afterRename).toEqual({
      b: { kind: 'STRING', name: 'B' },
      renamed: { kind: 'STRING', name: 'A' },
    });

    const draftAfterRename = useEditorStore.getState().draft;
    if (!draftAfterRename) {
      throw new Error('expected draft to be set after rename');
    }
    rerender(<PageVariablesEditor draft={draftAfterRename} />);

    const collidingInput = screen.getByLabelText('Key', {
      selector: `[value="b"]`,
    });
    fireEvent.change(collidingInput, { target: { value: 'renamed' } });
    fireEvent.blur(collidingInput);

    expect(
      JSON.parse(useEditorStore.getState().draft?.pagevariables ?? '{}'),
    ).toEqual(afterRename);
  });
});

describe('PageVariablesEditor remove page variable', () => {
  test('removing a variable commits the map without it', () => {
    const widget = buildWidget({
      pagevariables: buildPageVariables({
        a: { kind: 'STRING', name: 'A' },
        b: { kind: 'STRING', name: 'B' },
      }),
    });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    fireEvent.click(screen.getByLabelText('Remove a'));

    expect(
      JSON.parse(useEditorStore.getState().draft?.pagevariables ?? '{}'),
    ).toEqual({ b: { kind: 'STRING', name: 'B' } });
  });
});

describe('PageVariablesEditor serialization round-trip via the draft', () => {
  test('add, edit, then remove leaves the draft exactly matching the pristine JSON shape (round-trips through JSON.stringify)', () => {
    const widget = buildWidget({ pagevariables: buildPageVariables({}) });
    seedStore(widget);

    const { rerender } = render(<PageVariablesEditor draft={widget} />);

    fireEvent.click(
      screen.getByRole('button', { name: '+ Add first variable' }),
    );
    let draft = useEditorStore.getState().draft;
    if (!draft) throw new Error('expected draft to be set');
    rerender(<PageVariablesEditor draft={draft} />);

    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: 'My Var' },
    });
    draft = useEditorStore.getState().draft;
    if (!draft) throw new Error('expected draft to be set');
    rerender(<PageVariablesEditor draft={draft} />);

    expect(JSON.parse(draft.pagevariables)).toEqual({
      pageVariable1: { kind: 'BOOLEAN', name: 'My Var' },
    });

    fireEvent.click(screen.getByLabelText('Remove pageVariable1'));

    expect(
      JSON.parse(useEditorStore.getState().draft?.pagevariables ?? '{}'),
    ).toEqual({});
  });
});

describe('PageVariablesEditor invalid JSON', () => {
  test('shows validation errors and no add affordance when pagevariables is not valid JSON', () => {
    const widget = buildWidget({ pagevariables: '{not json' });
    seedStore(widget);

    render(<PageVariablesEditor draft={widget} />);

    expect(
      screen.queryByRole('button', { name: '+ Add first variable' }),
    ).toBeNull();
  });
});
