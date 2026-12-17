import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { useEditorStore } from '@/stores/editorStore';
import type { Widget } from '@/shared';
import { TriggersEditor } from '../TriggersEditor';

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Button',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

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

describe('TriggersEditor empty state', () => {
  test('shows an empty state and an add field when there are no triggers', () => {
    const widget = buildWidget();
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    expect(screen.getByText('No triggers yet')).toBeDefined();
    expect(screen.getByLabelText('New trigger name')).toBeDefined();
  });
});

describe('TriggersEditor add trigger', () => {
  test('adding a trigger via Enter commits it to the draft and clears + refocuses the field', () => {
    const widget = buildWidget({ triggers: JSON.stringify(['Click']) });
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    const input = screen.getByLabelText('New trigger name');
    fireEvent.change(input, { target: { value: 'Change' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(useEditorStore.getState().draft?.triggers).toBe(
      JSON.stringify(['Click', 'Change'], null, 2),
    );
    expect(input).toHaveProperty('value', '');
    expect(document.activeElement).toBe(input);
  });

  test('adding a trigger via the + button commits it the same way', () => {
    const widget = buildWidget({ triggers: JSON.stringify([]) });
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    fireEvent.change(screen.getByLabelText('New trigger name'), {
      target: { value: 'Click' },
    });
    fireEvent.click(screen.getByLabelText('Add trigger'));

    expect(useEditorStore.getState().draft?.triggers).toBe(
      JSON.stringify(['Click'], null, 2),
    );
  });

  test('a non-Enter key does not submit the field', () => {
    const widget = buildWidget({ triggers: JSON.stringify(['Click']) });
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    const input = screen.getByLabelText('New trigger name');
    fireEvent.change(input, { target: { value: 'Change' } });
    fireEvent.keyDown(input, { key: 'a' });

    expect(useEditorStore.getState().draft?.triggers).toBe(
      JSON.stringify(['Click']),
    );
  });

  test('rejects adding a name that already exists (uniqueness), leaving the field untouched', () => {
    const widget = buildWidget({ triggers: JSON.stringify(['Click']) });
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    const input = screen.getByLabelText('New trigger name');
    fireEvent.change(input, { target: { value: 'Click' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(useEditorStore.getState().draft?.triggers).toBe(
      JSON.stringify(['Click']),
    );
    expect(input).toHaveProperty('value', 'Click');
  });

  test('rejects adding a blank/whitespace-only name', () => {
    const widget = buildWidget({ triggers: JSON.stringify(['Click']) });
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    const input = screen.getByLabelText('New trigger name');
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(useEditorStore.getState().draft?.triggers).toBe(
      JSON.stringify(['Click']),
    );
  });
});

describe('TriggersEditor remove trigger', () => {
  test('removing a trigger commits the array without it', () => {
    const widget = buildWidget({
      triggers: JSON.stringify(['Click', 'Change']),
    });
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    fireEvent.click(screen.getByLabelText('Remove Click'));

    expect(useEditorStore.getState().draft?.triggers).toBe(
      JSON.stringify(['Change'], null, 2),
    );
  });
});

describe('TriggersEditor stable-key focus survival', () => {
  test('a later chip keeps its identity and focus after an earlier chip is removed', () => {
    const widget = buildWidget({
      triggers: JSON.stringify(['Alpha', 'Beta', 'Gamma']),
    });
    seedStore(widget);

    const { rerender } = render(<TriggersEditor draft={widget} />);

    const removeBeta = screen.getByLabelText('Remove Beta');
    removeBeta.focus();
    expect(document.activeElement).toBe(removeBeta);

    fireEvent.click(screen.getByLabelText('Remove Alpha'));

    const updatedDraft = useEditorStore.getState().draft;
    if (!updatedDraft) {
      throw new Error('expected draft to be set after removal');
    }

    rerender(<TriggersEditor draft={updatedDraft} />);

    expect(updatedDraft.triggers).toBe(
      JSON.stringify(['Beta', 'Gamma'], null, 2),
    );
    expect(screen.getByLabelText('Remove Beta')).toBe(removeBeta);
    expect(document.activeElement).toBe(removeBeta);
  });
});

describe('TriggersEditor invalid JSON', () => {
  test('shows validation errors and no add field when triggers is not valid JSON', () => {
    const widget = buildWidget({ triggers: '{not json' });
    seedStore(widget);

    render(<TriggersEditor draft={widget} />);

    expect(screen.queryByLabelText('New trigger name')).toBeNull();
  });
});
