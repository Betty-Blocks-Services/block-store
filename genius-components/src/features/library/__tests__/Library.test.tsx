import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { isReadonly } from '@/lib/api';
import { useEditorStore } from '@/stores/editorStore';
import { useWidgetStore } from '@/stores/widgetStore';
import type { Widget } from '@/shared';
import { Library, type LibraryProps } from '../Library';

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

const seedWidgets = (widgets: Widget[]): void => {
  useWidgetStore.setState({ hasLoaded: true, isLoading: false, widgets });
};

const renderLibrary = (
  props?: LibraryProps,
): ReturnType<typeof createMemoryRouter> => {
  const router = createMemoryRouter(
    [{ element: <Library {...props} />, path: '*' }],
    {
      initialEntries: ['/component-editor'],
    },
  );

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  useWidgetStore.setState({
    create: async () => undefined,
    hasLoaded: false,
    isLoading: false,
    widgets: [],
  });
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

describe('Library widget list rendering', () => {
  test('renders widgets grouped by category, sorted within each group', () => {
    seedWidgets([
      buildWidget({ category: 'Layout', name: 'Zebra' }),
      buildWidget({ category: 'Layout', name: 'Alpha' }),
      buildWidget({ category: 'Inputs', name: 'Button' }),
    ]);

    renderLibrary();

    expect(screen.getByText('Inputs')).toBeDefined();
    expect(screen.getByText('Layout')).toBeDefined();

    const names = screen
      .getAllByText(/Alpha|Zebra|Button/)
      .map((element) => element.textContent);
    expect(names).toEqual(['Button', 'Alpha', 'Zebra']);
  });

  test('falls back to "Other" for widgets with no category', () => {
    seedWidgets([buildWidget({ category: '', name: 'Mystery' })]);

    renderLibrary();

    expect(screen.getByText('Other')).toBeDefined();
  });

  test('shows the display name when set, otherwise the raw name', () => {
    seedWidgets([
      buildWidget({ displayName: 'Primary Button', name: 'Button' }),
    ]);

    renderLibrary();

    expect(screen.getByText('Primary Button')).toBeDefined();
    expect(screen.queryByText('Button')).toBeNull();
  });

  test('highlights the currently selected widget', () => {
    seedWidgets([buildWidget({ name: 'Button' })]);
    useEditorStore.setState({ selectedName: 'Button' });

    renderLibrary();

    const row = screen.getByText('Button').closest('div[class*="border-l-"]');
    expect(row).not.toBeNull();
  });

  test('shows the package icon placeholder when a widget has no icon, and its description when present', () => {
    seedWidgets([buildWidget({ description: 'A clickable button' })]);

    renderLibrary();

    expect(screen.getByText('📦')).toBeDefined();
    expect(screen.getByText('A clickable button')).toBeDefined();
  });

  test('falls back to a placeholder when a widget has no description', () => {
    seedWidgets([buildWidget({ description: '' })]);

    renderLibrary();

    expect(screen.getByText('No description available')).toBeDefined();
  });
});

describe('Library search filtering', () => {
  test('filters the list by name/displayName/description as the query changes', () => {
    seedWidgets([
      buildWidget({ description: 'A clickable button', name: 'Button' }),
      buildWidget({ description: 'Renders a table', name: 'Table' }),
    ]);

    renderLibrary();

    fireEvent.change(screen.getByPlaceholderText('Search components…'), {
      target: { value: 'clickable' },
    });

    expect(screen.getByText('Button')).toBeDefined();
    expect(screen.queryByText('Table')).toBeNull();
  });

  test('shows an empty-search state when nothing matches, and clears via the clear button', () => {
    seedWidgets([buildWidget({ name: 'Button' })]);

    renderLibrary();

    const searchField = screen.getByPlaceholderText('Search components…');
    fireEvent.change(searchField, { target: { value: 'nonexistent' } });

    expect(screen.getByText('No components match "nonexistent"')).toBeDefined();

    fireEvent.click(screen.getByLabelText('Clear search'));

    expect(searchField).toHaveProperty('value', '');
    expect(screen.getByText('Button')).toBeDefined();
  });

  test('Escape clears a non-empty search field', () => {
    seedWidgets([buildWidget({ name: 'Button' })]);

    renderLibrary();

    const searchField = screen.getByPlaceholderText('Search components…');
    fireEvent.change(searchField, { target: { value: 'abc' } });
    fireEvent.keyDown(searchField, { key: 'Escape' });

    expect(searchField).toHaveProperty('value', '');
  });

  test('Escape on an already-empty search field is a no-op', () => {
    seedWidgets([buildWidget({ name: 'Button' })]);

    renderLibrary();

    const searchField = screen.getByPlaceholderText('Search components…');
    fireEvent.keyDown(searchField, { key: 'Escape' });

    expect(screen.getByText('Button')).toBeDefined();
  });
});

describe('Library type filter', () => {
  test('filtering by type shows only matching widgets', () => {
    seedWidgets([
      buildWidget({ name: 'Button', type: 'component' }),
      buildWidget({ name: 'HomePage', type: 'widget' }),
    ]);

    renderLibrary();

    fireEvent.change(screen.getByRole('combobox', { name: '' }), {
      target: { value: 'widget' },
    });

    expect(screen.getByText('HomePage')).toBeDefined();
    expect(screen.queryByText('Button')).toBeNull();
  });
});

describe('Library selection', () => {
  test('clicking a widget row calls selectWidget, which navigates to its component-editor route', () => {
    seedWidgets([buildWidget({ name: 'Button' })]);

    const router = renderLibrary();

    fireEvent.click(screen.getByText('Button'));

    expect(router.state.location.pathname).toBe('/component-editor/Button');
  });

  test('clicking the already-selected widget does not navigate again', () => {
    seedWidgets([buildWidget({ name: 'Button' })]);
    useEditorStore.setState({ selectedName: 'Button' });

    const router = renderLibrary();

    fireEvent.click(screen.getByText('Button'));

    expect(router.state.location.pathname).toBe('/component-editor');
  });
});

describe('Library category collapse', () => {
  test('clicking a category header collapses and re-expands its widget list', () => {
    seedWidgets([buildWidget({ category: 'Inputs', name: 'Button' })]);

    renderLibrary();

    const header = screen.getByText('Inputs');
    expect(screen.getByText('Button')).toBeDefined();

    fireEvent.click(header);
    expect(screen.queryByText('Button')).toBeNull();

    fireEvent.click(header);
    expect(screen.getByText('Button')).toBeDefined();
  });
});

describe('Library add component flow (isReadonly resolves true under bun test, matching production readonly deployments)', () => {
  test('the Add Component and Download JSON buttons render disabled, and the AddComponentModal starts closed', () => {
    expect(isReadonly).toBe(true);
    seedWidgets([]);

    renderLibrary();

    expect(
      screen.getByRole('button', { name: 'Add Component' }),
    ).toHaveProperty('disabled', true);
    expect(
      screen.getByRole('button', { name: 'Download JSON' }),
    ).toHaveProperty('disabled', true);
    expect(
      screen.getByRole('button', { name: 'Download Prefabs' }),
    ).toHaveProperty('disabled', true);
    expect(
      screen.getByRole('button', { name: 'Download Interactions' }),
    ).toHaveProperty('disabled', true);
    expect(screen.queryByText('Add component')).toBeNull();
  });

  test('a disabled Add Component button does not open the modal even when clicked (React blocks the synthetic click for a disabled element at the fiber level — removing the DOM "disabled" attribute by hand does not bypass this)', () => {
    seedWidgets([]);

    renderLibrary();

    const addButton = screen.getByRole('button', { name: 'Add Component' });
    addButton.removeAttribute('disabled');
    fireEvent.click(addButton);

    expect(screen.queryByText('Add component')).toBeNull();
  });
});

describe('Library add component flow (dev mode: isReadonly resolves false)', () => {
  const mockExportData = { mock: 'export' };

  const devProps: LibraryProps = {
    fetchExport: () => Promise.resolve(mockExportData),
    fetchInteractionsExport: () => Promise.resolve(mockExportData),
    fetchPrefabsExport: () => Promise.resolve(mockExportData),
    readonly: false,
  };

  test('renders, sorts, filters, collapses, and navigates widgets, with Escape clearing an active search', () => {
    seedWidgets([
      buildWidget({ category: 'Layout', name: 'Zebra' }),
      buildWidget({ category: 'Layout', name: 'Alpha' }),
      buildWidget({
        category: 'Inputs',
        icon: 'ButtonIcon',
        name: 'Button',
        type: 'component',
      }),
      buildWidget({ category: 'Inputs', name: 'HomePage', type: 'widget' }),
    ]);

    const router = renderLibrary(devProps);

    expect(screen.getByText('Inputs')).toBeDefined();
    expect(screen.getByText('Layout')).toBeDefined();

    const names = screen
      .getAllByText(/Alpha|Zebra|Button|HomePage/)
      .map((element) => element.textContent);
    expect(names).toEqual(['Button', 'HomePage', 'Alpha', 'Zebra']);

    fireEvent.change(screen.getByRole('combobox', { name: '' }), {
      target: { value: 'widget' },
    });
    expect(screen.getByText('HomePage')).toBeDefined();
    expect(screen.queryByText('Button')).toBeNull();
    fireEvent.change(screen.getByRole('combobox', { name: '' }), {
      target: { value: '' },
    });

    const searchField = screen.getByPlaceholderText('Search components…');
    fireEvent.change(searchField, { target: { value: 'zebra' } });
    fireEvent.keyDown(searchField, { key: 'Escape' });
    expect(searchField).toHaveProperty('value', '');

    fireEvent.change(searchField, { target: { value: 'zebra' } });
    fireEvent.click(screen.getByLabelText('Clear search'));
    expect(searchField).toHaveProperty('value', '');

    const inputsHeader = screen.getByText('Inputs');
    fireEvent.click(inputsHeader);
    expect(screen.queryByText('Button')).toBeNull();
    fireEvent.click(inputsHeader);
    expect(screen.getByText('Button')).toBeDefined();

    fireEvent.click(screen.getByText('Button'));
    expect(router.state.location.pathname).toBe('/component-editor/Button');
  });

  test('the Add Component and Download JSON buttons are enabled, and Download JSON exports the widgets JSON', async () => {
    seedWidgets([]);

    renderLibrary(devProps);

    expect(
      screen.getByRole('button', { name: 'Add Component' }),
    ).toHaveProperty('disabled', false);
    const downloadButton = screen.getByRole('button', {
      name: 'Download JSON',
    });
    expect(downloadButton).toHaveProperty('disabled', false);

    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const originalClick = HTMLAnchorElement.prototype.click;
    let clickedHref = '';

    URL.createObjectURL = mock(() => 'blob:mock-url');
    URL.revokeObjectURL = mock(() => {});
    HTMLAnchorElement.prototype.click = function (
      this: HTMLAnchorElement,
    ): void {
      clickedHref = this.href;
    };

    try {
      fireEvent.click(downloadButton);
      await waitFor(() => expect(clickedHref).toBe('blob:mock-url'));
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
      HTMLAnchorElement.prototype.click = originalClick;
    }
  });

  test('the Download Prefabs and Download Interactions buttons are enabled and trigger a download', async () => {
    seedWidgets([]);

    renderLibrary(devProps);

    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const originalClick = HTMLAnchorElement.prototype.click;
    let clickCount = 0;

    URL.createObjectURL = mock(() => 'blob:mock-url');
    URL.revokeObjectURL = mock(() => {});
    HTMLAnchorElement.prototype.click = function (): void {
      clickCount += 1;
    };

    try {
      const prefabsButton = screen.getByRole('button', {
        name: 'Download Prefabs',
      });
      const interactionsButton = screen.getByRole('button', {
        name: 'Download Interactions',
      });
      expect(prefabsButton).toHaveProperty('disabled', false);
      expect(interactionsButton).toHaveProperty('disabled', false);

      fireEvent.click(prefabsButton);
      await waitFor(() => expect(clickCount).toBe(1));

      fireEvent.click(interactionsButton);
      await waitFor(() => expect(clickCount).toBe(2));
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
      HTMLAnchorElement.prototype.click = originalClick;
    }
  });

  test('cancelling the modal closes it without creating a widget', () => {
    seedWidgets([]);

    const router = renderLibrary(devProps);

    fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));
    expect(screen.getByText('Add component')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Add component')).toBeNull();
    expect(router.state.location.pathname).toBe('/component-editor');
  });

  test('confirming the modal creates the widget and navigates to it', async () => {
    const widget = buildWidget({ name: 'NewWidget' });
    useWidgetStore.setState({ create: async () => widget });
    seedWidgets([]);

    const router = renderLibrary(devProps);

    fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'newWidget' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.queryByText('Add component')).toBeNull();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/component-editor/NewWidget',
      ),
    );
  });

  test('a create() call that resolves undefined does not navigate', async () => {
    useWidgetStore.setState({ create: async () => undefined });
    seedWidgets([]);

    const router = renderLibrary(devProps);

    fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'ghost' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(screen.queryByText('Add component')).toBeNull());
    expect(router.state.location.pathname).toBe('/component-editor');
  });
});
