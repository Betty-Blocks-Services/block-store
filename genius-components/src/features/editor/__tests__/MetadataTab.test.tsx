import type { ComponentType, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type { EditorProps } from '@monaco-editor/react';

import { MonacoLeafProvider } from '@/lib/monaco';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import { MetadataTab } from '../MetadataTab';

const NullMonacoEditor = (() => null) as ComponentType<EditorProps>;

const renderMetadataTab = (widget: Widget): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoEditor: NullMonacoEditor }}>
      <MetadataTab draft={widget} />
    </MonacoLeafProvider>,
  );

const rerenderMetadataTab = (
  rerender: (element: ReactElement) => void,
  widget: Widget,
): void =>
  rerender(
    <MonacoLeafProvider value={{ MonacoEditor: NullMonacoEditor }}>
      <MetadataTab draft={widget} />
    </MonacoLeafProvider>,
  );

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
  useEditorUiStore.setState({
    activeTab: 'metadata',
    codeSubTab: 'jss',
    focusRequest: null,
    previewSourceOverride: null,
    rightPaneView: 'playground',
  });
});

afterEach(() => {
  cleanup();
});

describe('MetadataTab icon', () => {
  test('picking an icon from the grid commits it via setDraftField', () => {
    const widget = buildWidget({ icon: 'ButtonIcon' });
    seedStore(widget);

    renderMetadataTab(widget);

    fireEvent.click(
      screen.getByRole('button', { name: 'Change icon (ButtonIcon)' }),
    );
    fireEvent.click(screen.getByAltText('CheckboxIcon'));

    expect(useEditorStore.getState().draft?.icon).toBe('CheckboxIcon');
  });
});

describe('MetadataTab display name', () => {
  test('falls back to the component name and commits edits via setDraftField', () => {
    const widget = buildWidget({ displayName: undefined, name: 'Button' });
    seedStore(widget);

    renderMetadataTab(widget);

    expect(screen.getByText('Button')).toBeDefined();

    fireEvent.click(screen.getByText('Button'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Nice Button' },
    });
    fireEvent.blur(screen.getByRole('textbox'));

    expect(useEditorStore.getState().draft?.displayName).toBe('Nice Button');
  });
});

describe('MetadataTab code name', () => {
  test('renders a locked, read-only component tag with no interactive setter', () => {
    const widget = buildWidget({ name: 'Button' });
    seedStore(widget);

    const { container } = renderMetadataTab(widget);

    const codeName = screen.getByText('<Button />');
    expect(codeName.closest('code')).toBeTruthy();
    expect(container.querySelector('code svg')).toBeTruthy();

    fireEvent.click(codeName);

    expect(useEditorStore.getState().draft?.name).toBe('Button');
  });
});

describe('MetadataTab type toggle', () => {
  test('clicking Widget flips aria-selected and commits the type', () => {
    const widget = buildWidget({ type: 'component' });
    seedStore(widget);

    const { rerender } = renderMetadataTab(widget);

    const group = screen.getByRole('tablist', { name: 'Widget type' });
    expect(
      within(group)
        .getByRole('tab', { name: 'Component' })
        .getAttribute('aria-selected'),
    ).toBe('true');

    fireEvent.click(within(group).getByRole('tab', { name: 'Widget' }));

    expect(useEditorStore.getState().draft?.type).toBe('widget');

    const updatedDraft = useEditorStore.getState().draft;
    if (!updatedDraft) {
      throw new Error('expected draft to be set after the type toggle');
    }

    rerenderMetadataTab(rerender, updatedDraft);

    const updatedGroup = screen.getByRole('tablist', { name: 'Widget type' });
    expect(
      within(updatedGroup)
        .getByRole('tab', { name: 'Widget' })
        .getAttribute('aria-selected'),
    ).toBe('true');
    expect(
      within(updatedGroup)
        .getByRole('tab', { name: 'Component' })
        .getAttribute('aria-selected'),
    ).toBe('false');
  });
});

describe('MetadataTab free-text fields', () => {
  test('category, description, purpose, instructions and tags each commit via InlineEditable', () => {
    const widget = buildWidget({
      category: 'Layout',
      description: 'Original description',
      instructions: 'Original instructions',
      purpose: 'Original purpose',
      tags: 'original-tag',
    });
    seedStore(widget);

    renderMetadataTab(widget);

    const commitField = (originalValue: string, nextValue: string): void => {
      fireEvent.click(screen.getByText(originalValue));
      fireEvent.change(screen.getByRole('textbox'), {
        target: { value: nextValue },
      });
      fireEvent.blur(screen.getByRole('textbox'));
    };

    commitField('Layout', 'Forms');
    expect(useEditorStore.getState().draft?.category).toBe('Forms');

    commitField('Original description', 'New description');
    expect(useEditorStore.getState().draft?.description).toBe(
      'New description',
    );

    commitField('Original purpose', 'New purpose');
    expect(useEditorStore.getState().draft?.purpose).toBe('New purpose');

    commitField('Original instructions', 'New instructions');
    expect(useEditorStore.getState().draft?.instructions).toBe(
      'New instructions',
    );

    commitField('original-tag', 'new-tag');
    expect(useEditorStore.getState().draft?.tags).toBe('new-tag');
  });
});

describe('MetadataTab option usage notes', () => {
  test('shows an info banner with a note for a non-listed JSX option', () => {
    const widget = buildWidget({ jsx: 'options.foo', params: '[]' });
    seedStore(widget);

    renderMetadataTab(widget);

    expect(screen.getByText('Option usage notes')).toBeDefined();
    expect(screen.getByText('Non-listed option in JSX: "foo"')).toBeDefined();
  });

  test('renders no info banner when there are no option usage notes', () => {
    const widget = buildWidget({ jsx: '<div />', params: '[]' });
    seedStore(widget);

    renderMetadataTab(widget);

    expect(screen.queryByText('Option usage notes')).toBeNull();
  });
});
