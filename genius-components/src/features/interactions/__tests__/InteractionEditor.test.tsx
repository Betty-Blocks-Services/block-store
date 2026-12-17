import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import type { ComponentType, ReactElement } from 'react';
import type { EditorProps } from '@monaco-editor/react';

import { MonacoLeafProvider } from '@/lib/monaco';
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useInteractionEditorUiStore } from '@/stores/interactionEditorUiStore';
import type { Interaction } from '@/shared';
import { computeInteractionChangeTree } from '../changes/computeInteractionChangeTree';
import type { InteractionChangeTree } from '../changes/types';
import { InteractionEditor } from '../InteractionEditor';

interface MockMonacoEditorProps {
  onChange?: (value: string | undefined) => void;
  value: string;
}

const MockMonacoEditor = ({
  onChange,
  value,
}: MockMonacoEditorProps): ReactElement => (
  <textarea
    aria-label="code editor"
    onChange={(event) => onChange?.(event.target.value)}
    value={value}
  />
);

const MonacoEditorStub = MockMonacoEditor as ComponentType<EditorProps>;

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: '',
  function: 'return 1;',
  label: '',
  name: 'onClick',
  options: [],
  type: 'Trigger',
  version: '1.0.0',
  ...overrides,
});

const seedStore = (draft: Interaction | null, pristine = draft): void => {
  useInteractionEditorStore.setState({
    dirty: false,
    draft,
    pristine,
    selectedName: draft?.name ?? null,
  });
};

const renderInteractionEditor = (
  changeTree: InteractionChangeTree = { count: 0, groups: [] },
): ReturnType<typeof createMemoryRouter> => {
  const draft = useInteractionEditorStore.getState().draft;

  const router = createMemoryRouter(
    [
      {
        Component: (): ReactElement => (
          <MonacoLeafProvider value={{ MonacoEditor: MonacoEditorStub }}>
            <InteractionEditor changeTree={changeTree} draft={draft} />
          </MonacoLeafProvider>
        ),
        path: '*',
      },
    ],
    { initialEntries: ['/interaction-editor/onClick'] },
  );

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  useInteractionEditorUiStore.setState({
    activeTab: 'details',
    isChangesPanelOpen: false,
  });
});

afterEach(() => {
  cleanup();
});

describe('InteractionEditor empty state', () => {
  test('shows a placeholder message when there is no draft to edit', () => {
    seedStore(null);

    renderInteractionEditor();

    expect(
      screen.getByText('Select an interaction to edit it, or add a new one.'),
    ).toBeDefined();
  });
});

describe('InteractionEditor details tab', () => {
  test('renders the locked name and edits label/description via setDraftField', () => {
    seedStore(buildInteraction({ name: 'onClick' }));

    renderInteractionEditor();

    expect(screen.getByText('onClick')).toBeDefined();

    const labelWrapper = screen.getByText('Label').parentElement;
    if (!labelWrapper) throw new Error('label wrapper not found');
    const clickableLabel = labelWrapper.querySelector(
      '[class*="cursor-pointer"]',
    );
    if (!clickableLabel) throw new Error('clickable label field not found');
    fireEvent.click(clickableLabel);

    const labelInput = screen.getByDisplayValue('');
    fireEvent.change(labelInput, { target: { value: 'Click handler' } });
    fireEvent.blur(labelInput);

    expect(useInteractionEditorStore.getState().draft?.label).toBe(
      'Click handler',
    );

    const descriptionWrapper = screen.getByText('Description').parentElement;
    if (!descriptionWrapper) throw new Error('description wrapper not found');
    const clickableDescription = descriptionWrapper.querySelector(
      '[class*="cursor-pointer"]',
    );
    if (!clickableDescription) {
      throw new Error('clickable description field not found');
    }
    fireEvent.click(clickableDescription);

    const descriptionInput = screen.getByDisplayValue('');
    fireEvent.change(descriptionInput, {
      target: { value: 'Handles a click event' },
    });
    fireEvent.blur(descriptionInput);

    expect(useInteractionEditorStore.getState().draft?.description).toBe(
      'Handles a click event',
    );
  });

  test('renders and edits the Index field via setDraftField', () => {
    seedStore(buildInteraction({ index: 3, name: 'onClick' }));

    renderInteractionEditor();

    const indexWrapper = screen.getByText('Index').parentElement;
    if (!indexWrapper) throw new Error('index wrapper not found');
    const clickableIndex = indexWrapper.querySelector(
      '[class*="cursor-pointer"]',
    );
    if (!clickableIndex) throw new Error('clickable index field not found');
    fireEvent.click(clickableIndex);

    const indexInput = screen.getByDisplayValue('3');
    fireEvent.change(indexInput, { target: { value: '7' } });
    fireEvent.blur(indexInput);

    expect(useInteractionEditorStore.getState().draft?.index).toBe(7);
  });

  test('keeps the current Index value when a keystroke would parse to an invalid value, and the field snaps back to it', () => {
    seedStore(buildInteraction({ index: 12, name: 'onClick' }));

    renderInteractionEditor();

    const indexWrapper = screen.getByText('Index').parentElement;
    if (!indexWrapper) throw new Error('index wrapper not found');
    const clickableIndex = indexWrapper.querySelector(
      '[class*="cursor-pointer"]',
    );
    if (!clickableIndex) throw new Error('clickable index field not found');
    fireEvent.click(clickableIndex);

    const indexInput = screen.getByDisplayValue('12');
    fireEvent.change(indexInput, { target: { value: '12.' } });
    fireEvent.blur(indexInput);

    expect(useInteractionEditorStore.getState().draft?.index).toBe(12);
    expect(indexWrapper.querySelector('span.truncate')?.textContent).toBe('12');
  });
});

describe('InteractionEditor tab navigation', () => {
  test('selecting a tab updates the store and navigates to the matching route slug', () => {
    seedStore(buildInteraction({ name: 'onClick' }));

    const router = renderInteractionEditor();

    fireEvent.click(screen.getByRole('tab', { name: 'Function' }));

    expect(useInteractionEditorUiStore.getState().activeTab).toBe('function');
    expect(router.state.location.pathname).toBe(
      '/interaction-editor/onClick/function',
    );
  });

  test('shows a changed status dot on tabs with pending changes', () => {
    const pristine = buildInteraction({ label: 'Old label', name: 'onClick' });
    const draft = buildInteraction({ label: 'New label', name: 'onClick' });
    seedStore(draft, pristine);

    const changeTree = computeInteractionChangeTree(pristine, draft);

    renderInteractionEditor(changeTree);

    const detailsTab = screen.getByRole('tab', { name: /^Details/ });
    expect(
      detailsTab.querySelector('[aria-label="Unsaved changes"]'),
    ).not.toBeNull();
  });
});

describe('InteractionEditor function tab', () => {
  test('renders the InteractionFunctionEditor wired to the draft function field', () => {
    seedStore(buildInteraction({ function: 'return 42;', name: 'onClick' }));

    renderInteractionEditor();

    fireEvent.click(screen.getByRole('tab', { name: 'Function' }));

    expect(screen.getByText('function')).toBeDefined();

    const functionTextbox = screen.getByLabelText('code editor');
    fireEvent.change(functionTextbox, { target: { value: 'return 43;' } });

    expect(useInteractionEditorStore.getState().draft?.function).toBe(
      'return 43;',
    );
  });
});

describe('InteractionEditor options tab', () => {
  test('renders the options editor for the current draft', () => {
    seedStore(buildInteraction({ name: 'onClick' }));

    renderInteractionEditor();

    fireEvent.click(screen.getByRole('tab', { name: 'Options' }));

    expect(screen.getByText('+ Add option')).toBeDefined();
  });

  test('adding an option applies the update against the freshest store draft', () => {
    seedStore(buildInteraction({ name: 'onClick' }));

    renderInteractionEditor();

    fireEvent.click(screen.getByRole('tab', { name: 'Options' }));
    fireEvent.click(screen.getByText('+ Add option'));

    expect(
      useInteractionEditorStore
        .getState()
        .draft?.options.map((option) => option.name),
    ).toEqual(['newOption']);
  });

  test('adding an option is a no-op when the store draft has gone stale (defensive guard)', () => {
    seedStore(buildInteraction({ name: 'onClick' }));

    renderInteractionEditor();

    fireEvent.click(screen.getByRole('tab', { name: 'Options' }));

    useInteractionEditorStore.setState({ draft: null });

    expect(() =>
      fireEvent.click(screen.getByText('+ Add option')),
    ).not.toThrow();
    expect(useInteractionEditorStore.getState().draft).toBeNull();
  });
});

describe('InteractionEditor arguments tab', () => {
  test('renders the arguments editor for the current draft', () => {
    seedStore(buildInteraction({ name: 'onClick' }));

    renderInteractionEditor();

    fireEvent.click(screen.getByRole('tab', { name: 'Arguments' }));

    expect(screen.getByText('+ Add argument')).toBeDefined();
  });
});
