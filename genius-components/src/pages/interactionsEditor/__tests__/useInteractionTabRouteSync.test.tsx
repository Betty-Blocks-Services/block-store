import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { useInteractionEditorStore } from '@/stores/interactionEditorStore';
import { useInteractionEditorUiStore } from '@/stores/interactionEditorUiStore';
import { useInteractionTabRouteSync } from '../useInteractionTabRouteSync';

const TabRouteSyncProbe = (): null => {
  useInteractionTabRouteSync();
  return null;
};

const buildRouter = (
  initialEntries: string[],
  initialIndex = initialEntries.length - 1,
) =>
  createMemoryRouter(
    [
      { Component: TabRouteSyncProbe, path: '/interaction-editor/:name/:tab' },
      { Component: TabRouteSyncProbe, path: '/interaction-editor/:name' },
    ],
    { initialEntries, initialIndex },
  );

const renderAtPath = (path: string) => {
  const router = buildRouter([path]);

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  useInteractionEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: 'runAction',
  });
  useInteractionEditorUiStore.setState({ activeTab: 'details' });
});

afterEach(() => {
  cleanup();
});

describe('useInteractionTabRouteSync', () => {
  test('sets the default (details) tab when there is no tab segment', () => {
    useInteractionEditorUiStore.setState({ activeTab: 'options' });

    renderAtPath('/interaction-editor/runAction');

    expect(useInteractionEditorUiStore.getState().activeTab).toBe('details');
  });

  test('applies a tab slug from the URL', () => {
    renderAtPath('/interaction-editor/runAction/options');

    expect(useInteractionEditorUiStore.getState().activeTab).toBe('options');
  });

  test('strips the retired changes tab slug, replacing to the default tab', async () => {
    const router = renderAtPath('/interaction-editor/runAction/changes');

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/interaction-editor/runAction',
      ),
    );
    expect(useInteractionEditorUiStore.getState().activeTab).toBe('details');
  });

  test('normalizes an invalid tab slug by stripping it from the URL, replacing rather than pushing the correction', async () => {
    const router = createMemoryRouter(
      [
        {
          Component: TabRouteSyncProbe,
          path: '/interaction-editor/:name/:tab',
        },
        { Component: TabRouteSyncProbe, path: '/interaction-editor/:name' },
        { Component: () => null, path: '/start' },
      ],
      {
        initialEntries: ['/start', '/interaction-editor/runAction/not-a-tab'],
        initialIndex: 1,
      },
    );

    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/interaction-editor/runAction',
      ),
    );

    act(() => {
      void router.navigate(-1);
    });

    await waitFor(() => expect(router.state.location.pathname).toBe('/start'));
  });

  test('does not apply the tab until the correct interaction is actually selected (cold-load ordering)', async () => {
    useInteractionEditorStore.setState({ selectedName: null });

    renderAtPath('/interaction-editor/runAction/options');

    expect(useInteractionEditorUiStore.getState().activeTab).toBe('details');

    act(() => {
      useInteractionEditorStore.setState({ selectedName: 'runAction' });
    });

    await waitFor(() =>
      expect(useInteractionEditorUiStore.getState().activeTab).toBe('options'),
    );
  });

  test('a POP navigation restores the tab encoded in the previous URL', async () => {
    const router = buildRouter(
      [
        '/interaction-editor/runAction/options',
        '/interaction-editor/runAction/arguments',
      ],
      1,
    );

    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(useInteractionEditorUiStore.getState().activeTab).toBe(
        'arguments',
      ),
    );

    act(() => {
      void router.navigate(-1);
    });

    await waitFor(() =>
      expect(useInteractionEditorUiStore.getState().activeTab).toBe('options'),
    );
  });
});
