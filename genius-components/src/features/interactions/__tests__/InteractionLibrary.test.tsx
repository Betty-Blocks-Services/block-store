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
import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useInteractionStore } from '@/stores/interactionStore';
import type { Interaction } from '@/shared';
import {
  InteractionLibrary,
  type InteractionLibraryProps,
} from '../InteractionLibrary';

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: '',
  function: '',
  label: '',
  name: 'onClick',
  options: [],
  type: 'Trigger',
  version: '1.0.0',
  ...overrides,
});

const seedInteractions = (interactions: Interaction[]): void => {
  useInteractionStore.setState({
    hasLoaded: true,
    interactions,
    isLoading: false,
  });
};

const renderInteractionLibrary = (
  props?: InteractionLibraryProps,
): ReturnType<typeof createMemoryRouter> => {
  const router = createMemoryRouter(
    [{ element: <InteractionLibrary {...props} />, path: '*' }],
    {
      initialEntries: ['/interaction-editor'],
    },
  );

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  useInteractionStore.setState({
    create: async () => undefined,
    hasLoaded: false,
    interactions: [],
    isLoading: false,
  });
  useInteractionEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
  });
});

afterEach(() => {
  cleanup();
});

describe('InteractionLibrary list rendering', () => {
  test('renders interactions grouped by type, sorted within each group', () => {
    seedInteractions([
      buildInteraction({ label: 'Zebra', name: 'zebra', type: 'Trigger' }),
      buildInteraction({ label: 'Alpha', name: 'alpha', type: 'Trigger' }),
      buildInteraction({ label: 'Button', name: 'button', type: 'Action' }),
    ]);

    renderInteractionLibrary();

    expect(screen.getByText('Action')).toBeDefined();
    expect(screen.getByText('Trigger')).toBeDefined();

    const names = screen
      .getAllByText(/Alpha|Zebra|Button/)
      .map((element) => element.textContent);
    expect(names).toEqual(['Button', 'Alpha', 'Zebra']);
  });

  test('falls back to "Other" for interactions with no type', () => {
    seedInteractions([buildInteraction({ name: 'mystery', type: '' })]);

    renderInteractionLibrary();

    expect(screen.getByText('Other')).toBeDefined();
  });

  test('shows the label when set, otherwise the raw name', () => {
    seedInteractions([
      buildInteraction({ label: 'Primary Click', name: 'onClick' }),
    ]);

    renderInteractionLibrary();

    expect(screen.getByText('Primary Click')).toBeDefined();
    expect(screen.queryByText('onClick')).toBeNull();
  });

  test('highlights the currently selected interaction', () => {
    seedInteractions([buildInteraction({ name: 'onClick' })]);
    useInteractionEditorStore.setState({ selectedName: 'onClick' });

    renderInteractionLibrary();

    const row = screen.getByText('onClick').closest('div[class*="border-l-"]');
    expect(row).not.toBeNull();
  });

  test('shows the description when present', () => {
    seedInteractions([
      buildInteraction({ description: 'Fires on click', name: 'onClick' }),
    ]);

    renderInteractionLibrary();

    expect(screen.getByText('Fires on click')).toBeDefined();
  });

  test('falls back to a placeholder when a description is absent', () => {
    seedInteractions([buildInteraction({ description: '', name: 'onHover' })]);

    renderInteractionLibrary();

    expect(screen.getByText('No description available')).toBeDefined();
  });
});

describe('InteractionLibrary search filtering', () => {
  test('filters the list by name/label/description as the query changes', () => {
    seedInteractions([
      buildInteraction({ description: 'Fires on click', name: 'onClick' }),
      buildInteraction({ description: 'Fires on hover', name: 'onHover' }),
    ]);

    renderInteractionLibrary();

    fireEvent.change(screen.getByPlaceholderText('Search interactions…'), {
      target: { value: 'click' },
    });

    expect(screen.getByText('onClick')).toBeDefined();
    expect(screen.queryByText('onHover')).toBeNull();
  });

  test('shows an empty-search state when nothing matches, and clears via the clear button', () => {
    seedInteractions([buildInteraction({ name: 'onClick' })]);

    renderInteractionLibrary();

    const searchField = screen.getByPlaceholderText('Search interactions…');
    fireEvent.change(searchField, { target: { value: 'nonexistent' } });

    expect(
      screen.getByText('No interactions match "nonexistent"'),
    ).toBeDefined();

    fireEvent.click(screen.getByLabelText('Clear search'));

    expect(searchField).toHaveProperty('value', '');
    expect(screen.getByText('onClick')).toBeDefined();
  });

  test('Escape clears a non-empty search field', () => {
    seedInteractions([buildInteraction({ name: 'onClick' })]);

    renderInteractionLibrary();

    const searchField = screen.getByPlaceholderText('Search interactions…');
    fireEvent.change(searchField, { target: { value: 'abc' } });
    fireEvent.keyDown(searchField, { key: 'Escape' });

    expect(searchField).toHaveProperty('value', '');
  });

  test('Escape on an already-empty search field is a no-op', () => {
    seedInteractions([buildInteraction({ name: 'onClick' })]);

    renderInteractionLibrary();

    const searchField = screen.getByPlaceholderText('Search interactions…');
    fireEvent.keyDown(searchField, { key: 'Escape' });

    expect(screen.getByText('onClick')).toBeDefined();
  });
});

describe('InteractionLibrary selection', () => {
  test('clicking a row calls selectInteraction, which navigates to its interaction-editor route', () => {
    seedInteractions([buildInteraction({ name: 'onClick' })]);

    const router = renderInteractionLibrary();

    fireEvent.click(screen.getByText('onClick'));

    expect(router.state.location.pathname).toBe('/interaction-editor/onClick');
  });

  test('clicking the already-selected interaction does not navigate again', () => {
    seedInteractions([buildInteraction({ name: 'onClick' })]);
    useInteractionEditorStore.setState({ selectedName: 'onClick' });

    const router = renderInteractionLibrary();

    fireEvent.click(screen.getByText('onClick'));

    expect(router.state.location.pathname).toBe('/interaction-editor');
  });
});

describe('InteractionLibrary group collapse', () => {
  test('clicking a group header collapses and re-expands its interaction list', () => {
    seedInteractions([buildInteraction({ name: 'onClick', type: 'Trigger' })]);

    renderInteractionLibrary();

    const header = screen.getByText('Trigger');
    expect(screen.getByText('onClick')).toBeDefined();

    fireEvent.click(header);
    expect(screen.queryByText('onClick')).toBeNull();

    fireEvent.click(header);
    expect(screen.getByText('onClick')).toBeDefined();
  });
});

describe('InteractionLibrary add interaction flow (isReadonly resolves true under bun test)', () => {
  test('the Add Interaction and Download JSON buttons render disabled, and the modal starts closed', () => {
    expect(isReadonly).toBe(true);
    seedInteractions([]);

    renderInteractionLibrary();

    expect(
      screen.getByRole('button', { name: 'Add Interaction' }),
    ).toHaveProperty('disabled', true);
    expect(
      screen.getByRole('button', { name: 'Download JSON' }),
    ).toHaveProperty('disabled', true);
    expect(screen.queryByText('Add interaction')).toBeNull();
  });

  test('a disabled Add Interaction button does not open the modal even when clicked', () => {
    seedInteractions([]);

    renderInteractionLibrary();

    const addButton = screen.getByRole('button', { name: 'Add Interaction' });
    addButton.removeAttribute('disabled');
    fireEvent.click(addButton);

    expect(screen.queryByText('Add interaction')).toBeNull();
  });
});

describe('InteractionLibrary add interaction flow (dev mode: isReadonly resolves false)', () => {
  const mockExportData = { mock: 'export' };

  const devProps: InteractionLibraryProps = {
    fetchExport: () => Promise.resolve(mockExportData),
    readonly: false,
  };

  test('the Add Interaction and Download JSON buttons are enabled, and Download JSON exports the interactions JSON', async () => {
    seedInteractions([]);

    renderInteractionLibrary(devProps);

    expect(
      screen.getByRole('button', { name: 'Add Interaction' }),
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

  test('cancelling the modal closes it without creating an interaction', () => {
    seedInteractions([]);

    const router = renderInteractionLibrary(devProps);

    fireEvent.click(screen.getByRole('button', { name: 'Add Interaction' }));
    expect(screen.getByText('Add interaction')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Add interaction')).toBeNull();
    expect(router.state.location.pathname).toBe('/interaction-editor');
  });

  test('confirming the modal creates the interaction and navigates to it', async () => {
    const interaction = buildInteraction({ name: 'newInteraction' });
    useInteractionStore.setState({ create: async () => interaction });
    seedInteractions([]);

    const router = renderInteractionLibrary(devProps);

    fireEvent.click(screen.getByRole('button', { name: 'Add Interaction' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'newInteraction' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.queryByText('Add interaction')).toBeNull();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/interaction-editor/newInteraction',
      ),
    );
  });

  test('a create() call that resolves undefined does not navigate', async () => {
    useInteractionStore.setState({ create: async () => undefined });
    seedInteractions([]);

    const router = renderInteractionLibrary(devProps);

    fireEvent.click(screen.getByRole('button', { name: 'Add Interaction' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'ghostInteraction' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() =>
      expect(screen.queryByText('Add interaction')).toBeNull(),
    );
    expect(router.state.location.pathname).toBe('/interaction-editor');
  });
});
