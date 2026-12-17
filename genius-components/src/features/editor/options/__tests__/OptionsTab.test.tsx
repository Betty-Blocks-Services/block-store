import { useEffect, type ComponentType, type ReactElement } from 'react';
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
import { validate } from '@/lib/validation';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import { OptionsTab } from '../OptionsTab';

const NullMonacoEditor = (() => null) as ComponentType<EditorProps>;

let monacoMountCount = 0;

const MountCountingMonacoEditor = ((): ReactElement => {
  useEffect(() => {
    monacoMountCount += 1;
  }, []);

  return <div data-testid="mount-counting-editor" />;
}) as ComponentType<EditorProps>;

const renderOptionsTab = (draft: Widget): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoEditor: NullMonacoEditor }}>
      <OptionsTab draft={draft} />
    </MonacoLeafProvider>,
  );

const renderOptionsTabWithMountCounting = (
  draft: Widget,
): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoEditor: MountCountingMonacoEditor }}>
      <OptionsTab draft={draft} />
    </MonacoLeafProvider>,
  );

const rerenderOptionsTab = (
  rerender: (element: ReactElement) => void,
  draft: Widget,
): void =>
  rerender(
    <MonacoLeafProvider value={{ MonacoEditor: NullMonacoEditor }}>
      <OptionsTab draft={draft} />
    </MonacoLeafProvider>,
  );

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

const seedStore = (widget: Widget): void => {
  useEditorStore.setState({
    dirty: false,
    draft: widget,
    pristine: widget,
    selectedName: widget.name,
    switchCount: 0,
  });
};

const resetEditorUiStore = (): void => {
  useEditorUiStore.setState({
    activeTab: 'metadata',
    codeSubTab: 'jss',
    focusRequest: null,
    previewSourceOverride: null,
    rightPaneView: 'playground',
  });
};

beforeEach(() => {
  monacoMountCount = 0;
  resetEditorUiStore();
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

describe('OptionsTab invalid JSON fallback', () => {
  test('shows the fallback warning, falls both editors to JSON view, and disables the Structured segment', () => {
    const widget = buildWidget({ params: '{bad' });
    seedStore(widget);

    renderOptionsTab(widget);

    expect(screen.getByText(/aren't valid JSON/)).toBeDefined();
    expect(screen.getAllByText('Options').length).toBeGreaterThan(0);
    expect(screen.getByText('Options Categories')).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Structured' })).toHaveProperty(
      'disabled',
      true,
    );
  });
});

describe('OptionsTab empty selection', () => {
  test('renders the outline and an empty detail pane when there are no options', () => {
    const widget = buildWidget({ optionsCategories: '[]', params: '[]' });
    seedStore(widget);

    renderOptionsTab(widget);

    expect(screen.getByText('Ungrouped')).toBeDefined();
    expect(screen.getByText(/Select an option to edit it/)).toBeDefined();
  });
});

describe('OptionsTab add-option popover', () => {
  test('opens on click, and Escape closes it and refocuses the trigger', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderOptionsTab(widget);

    const trigger = screen.getByRole('button', { name: '+ Add option' });
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: 'Add option' })).toBeDefined();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  test('opens on click, and an outside click closes it and refocuses the trigger', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderOptionsTab(widget);

    const trigger = screen.getByRole('button', { name: '+ Add option' });
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: 'Add option' })).toBeDefined();

    fireEvent.mouseDown(document.body);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

const currentDraft = (): Widget => {
  const draft = useEditorStore.getState().draft;
  if (!draft) throw new Error('expected a draft in the store');
  return draft;
};

describe('OptionsTab create option', () => {
  test('creating an option from the popover commits a uniquely-named option and selects it', () => {
    const widget = buildWidget({
      params: JSON.stringify([{ name: 'existing', type: 'string' }]),
    });
    seedStore(widget);

    const { rerender } = renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ Add option' }));
    const dialog = screen.getByRole('dialog', { name: 'Add option' });
    fireEvent.change(within(dialog).getByLabelText('Name'), {
      target: { value: 'newOption' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }));

    const params: unknown = JSON.parse(currentDraft().params);
    expect(Array.isArray(params)).toBe(true);
    expect(params).toContainEqual({ name: 'newOption', type: 'string' });

    rerenderOptionsTab(rerender, currentDraft());

    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'newOption');
  });
});

describe('OptionsTab add category', () => {
  test('appends a uniquely-named category, expanded and in naming mode', () => {
    const widget = buildWidget();
    seedStore(widget);

    const { rerender } = renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ New category' }));

    const categories: unknown = JSON.parse(currentDraft().optionsCategories);
    expect(categories).toEqual([{ label: 'New category', members: [] }]);

    rerenderOptionsTab(rerender, currentDraft());

    expect(screen.getByPlaceholderText('Category name')).toHaveProperty(
      'value',
      'New category',
    );
  });
});

const getBehaviorCategorySection = (): HTMLElement => {
  const behaviorHeading = screen.getByText('Behavior', { selector: 'span' });
  const section = behaviorHeading.closest('div')?.parentElement;
  if (!section) throw new Error('expected a Behavior category section');
  return section;
};

describe('OptionsTab focusRequest effect', () => {
  test('selects the option named by a params focus request and expands its (initially collapsed) category', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([
        { expanded: false, label: 'Behavior', members: ['disabled'] },
      ]),
      params: JSON.stringify([
        { name: 'label', type: 'variable' },
        { name: 'disabled', type: 'boolean' },
      ]),
    });
    seedStore(widget);
    useEditorUiStore.setState({
      focusRequest: { fieldKey: 'params', subKey: 'disabled', tab: 'options' },
    });

    renderOptionsTab(widget);

    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'disabled');
    expect(
      within(getBehaviorCategorySection()).getByText('disabled'),
    ).toBeDefined();
  });

  test('expands a collapsed category named by an optionsCategories focus request', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([
        { expanded: false, label: 'Behavior', members: ['disabled'] },
      ]),
      params: JSON.stringify([{ name: 'disabled', type: 'boolean' }]),
    });
    seedStore(widget);
    useEditorUiStore.setState({
      focusRequest: {
        fieldKey: 'optionsCategories',
        subKey: 'Behavior',
        tab: 'options',
      },
    });

    renderOptionsTab(widget);

    expect(
      within(getBehaviorCategorySection()).getByText('disabled'),
    ).toBeDefined();
  });
});

describe('OptionsTab malformed categories', () => {
  test('shows a ValidationErrors banner with the JSON parse error for optionsCategories', () => {
    const widget = buildWidget({
      optionsCategories: '{not valid',
      params: '[]',
    });
    seedStore(widget);

    renderOptionsTab(widget);

    const categoriesErrors = validate(
      'optionsCategories',
      widget.optionsCategories,
      { widget },
    ).errors;
    expect(categoriesErrors.length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(categoriesErrors[0].message).length,
    ).toBeGreaterThan(0);
  });
});

describe('OptionsTab focusRequest without a subKey', () => {
  test('reaffirms the ungrouped container without throwing when the params focus request carries no subKey', () => {
    const widget = buildWidget({
      params: JSON.stringify([{ name: 'label', type: 'variable' }]),
    });
    seedStore(widget);
    useEditorUiStore.setState({
      focusRequest: { fieldKey: 'params', tab: 'options' },
    });

    renderOptionsTab(widget);

    expect(screen.getByText('Ungrouped', { selector: 'span' })).toBeDefined();
  });
});

describe('OptionsTab add-option popover pointer/keyboard branches', () => {
  test('a click inside the popover does not close it', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ Add option' }));
    const dialog = screen.getByRole('dialog', { name: 'Add option' });

    fireEvent.mouseDown(within(dialog).getByLabelText('Name'));

    expect(screen.getByRole('dialog', { name: 'Add option' })).toBeDefined();
  });

  test('a non-Escape keydown while open does not close it', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ Add option' }));
    fireEvent.keyDown(document, { key: 'Enter' });

    expect(screen.getByRole('dialog', { name: 'Add option' })).toBeDefined();
  });
});

describe('OptionsTab create option into a named category', () => {
  test('adding an option to a category via the popover updates optionsCategories membership', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([{ label: 'Behavior', members: [] }]),
      params: '[]',
    });
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ Add option' }));
    const dialog = screen.getByRole('dialog', { name: 'Add option' });
    fireEvent.change(within(dialog).getByLabelText('Name'), {
      target: { value: 'flag' },
    });
    fireEvent.change(within(dialog).getByLabelText('Category'), {
      target: { value: 'cat-0' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }));

    const categories: unknown = JSON.parse(currentDraft().optionsCategories);
    expect(categories).toEqual([{ label: 'Behavior', members: ['flag'] }]);
  });
});

describe('OptionsTab category rename no-op', () => {
  test('blurring the category name input unchanged does not rewrite optionsCategories', () => {
    const widget = buildWidget();
    seedStore(widget);

    const { rerender } = renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ New category' }));
    rerenderOptionsTab(rerender, currentDraft());

    const beforeBlur = currentDraft().optionsCategories;
    fireEvent.blur(screen.getByPlaceholderText('Category name'));

    expect(currentDraft().optionsCategories).toBe(beforeBlur);
    expect(screen.queryByPlaceholderText('Category name')).toBeNull();
  });
});

describe('OptionsTab category rename with a sibling category', () => {
  test('renaming a new category to a free name keeps the sibling category untouched', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([{ label: 'Behavior', members: [] }]),
    });
    seedStore(widget);

    const { rerender } = renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ New category' }));
    rerenderOptionsTab(rerender, currentDraft());

    fireEvent.change(screen.getByPlaceholderText('Category name'), {
      target: { value: 'Layout' },
    });
    fireEvent.blur(screen.getByPlaceholderText('Category name'));

    const categories: unknown = JSON.parse(currentDraft().optionsCategories);
    expect(categories).toEqual([
      { label: 'Behavior', members: [] },
      { label: 'Layout', members: [] },
    ]);
  });
});

describe('OptionsTab remove category', () => {
  test('removing the category currently being named clears the naming state', () => {
    const widget = buildWidget();
    seedStore(widget);

    const { rerender } = renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: '+ New category' }));
    rerenderOptionsTab(rerender, currentDraft());

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove category New category' }),
    );

    const categories: unknown = JSON.parse(currentDraft().optionsCategories);
    expect(categories).toEqual([]);
    expect(screen.queryByPlaceholderText('Category name')).toBeNull();
  });
});

describe('OptionsTab option selection', () => {
  test('clicking an option row selects it', () => {
    const widget = buildWidget({
      params: JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
    });
    seedStore(widget);

    renderOptionsTab(widget);

    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'alpha');

    fireEvent.click(screen.getByText('beta'));

    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'beta');
  });
});

describe('OptionsTab inline add-option button', () => {
  test('the category add-option button creates a uniquely-named option inside that category', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([{ label: 'Behavior', members: [] }]),
      params: '[]',
    });
    seedStore(widget);

    const { rerender } = renderOptionsTab(widget);

    fireEvent.click(
      within(getBehaviorCategorySection()).getByRole('button', {
        name: '+ option',
      }),
    );

    const categories: unknown = JSON.parse(currentDraft().optionsCategories);
    expect(categories).toEqual([{ label: 'Behavior', members: ['newOption'] }]);

    rerenderOptionsTab(rerender, currentDraft());
    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'newOption');
  });
});

describe('OptionsTab auto-focus after creating an option', () => {
  test('focuses the new option name field once and does not refocus on later renders', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([{ label: 'Behavior', members: [] }]),
      params: '[]',
    });
    seedStore(widget);

    const { rerender } = renderOptionsTab(widget);

    fireEvent.click(
      within(getBehaviorCategorySection()).getByRole('button', {
        name: '+ option',
      }),
    );
    rerenderOptionsTab(rerender, currentDraft());

    const nameField = screen.getByLabelText('Name');
    expect(document.activeElement).toBe(nameField);

    nameField.blur();
    rerenderOptionsTab(rerender, currentDraft());

    expect(document.activeElement).not.toBe(nameField);
  });
});

describe('OptionsTab update option field', () => {
  test('editing the Label field commits the option content and keeps the current selection', () => {
    const widget = buildWidget({
      params: JSON.stringify([{ name: 'alpha', type: 'string' }]),
    });
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.change(screen.getByLabelText('Label'), {
      target: { value: 'Alpha label' },
    });
    fireEvent.blur(screen.getByLabelText('Label'));

    const params: unknown = JSON.parse(currentDraft().params);
    expect(params).toEqual([
      { label: 'Alpha label', name: 'alpha', type: 'string' },
    ]);
    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'alpha');
  });
});

describe('OptionsTab remove option', () => {
  test('removing the selected option commits removal and falls back to a sibling selection', () => {
    const widget = buildWidget({
      params: JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
    });
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: 'Remove option' }));

    const params: unknown = JSON.parse(currentDraft().params);
    expect(params).toEqual([{ name: 'beta', type: 'string' }]);
    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'beta');
  });
});

describe('OptionsTab move to container', () => {
  test('changing the Category select moves the option into that category', () => {
    const widget = buildWidget({
      optionsCategories: JSON.stringify([{ label: 'Behavior', members: [] }]),
      params: JSON.stringify([{ name: 'alpha', type: 'string' }]),
    });
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'cat-0' },
    });

    const categories: unknown = JSON.parse(currentDraft().optionsCategories);
    expect(categories).toEqual([{ label: 'Behavior', members: ['alpha'] }]);
  });
});

describe('OptionsTab reorder position', () => {
  test('changing the Position field reorders within the container', () => {
    const widget = buildWidget({
      params: JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
    });
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.change(screen.getByLabelText('Position within category'), {
      target: { value: '2' },
    });
    fireEvent.blur(screen.getByLabelText('Position within category'));

    const params: unknown = JSON.parse(currentDraft().params);
    expect(params).toEqual([
      { name: 'beta', type: 'string' },
      { name: 'alpha', type: 'string' },
    ]);
  });
});

describe('OptionsTab collapse toggle', () => {
  test('toggling collapse hides then shows the Ungrouped container body', () => {
    const widget = buildWidget({
      params: JSON.stringify([{ name: 'alpha', type: 'string' }]),
    });
    seedStore(widget);

    renderOptionsTab(widget);

    fireEvent.click(screen.getByRole('button', { name: 'Collapse category' }));

    expect(screen.queryByRole('button', { name: 'Drag alpha' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Expand category' }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Expand category' }));

    expect(screen.getByRole('button', { name: 'Drag alpha' })).toBeDefined();
  });
});

describe('OptionsTab advanced editor persistence', () => {
  test('selecting a different option does not remount the advanced JSON editor', () => {
    const widget = buildWidget({
      params: JSON.stringify([
        { name: 'alpha', type: 'string' },
        { name: 'beta', type: 'string' },
      ]),
    });
    seedStore(widget);

    renderOptionsTabWithMountCounting(widget);

    const baselineMountCount = monacoMountCount;
    expect(baselineMountCount).toBeGreaterThan(0);

    fireEvent.click(screen.getByText('beta'));

    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'beta');
    expect(monacoMountCount).toBe(baselineMountCount);
  });

  test('switching between the structured and JSON view does not remount the advanced JSON editor', () => {
    const widget = buildWidget({
      params: JSON.stringify([{ name: 'alpha', type: 'string' }]),
    });
    seedStore(widget);

    renderOptionsTabWithMountCounting(widget);

    const baselineMountCount = monacoMountCount;
    expect(baselineMountCount).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: 'View/edit JSON' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Structured' }));

    expect(monacoMountCount).toBe(baselineMountCount);
  });
});
