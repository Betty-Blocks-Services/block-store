import { type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { useChangeReview } from '@/features/editor';
import type { ChangeLocation } from '@/lib/changes';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import { useComponentTabRouteSync } from '../useComponentTabRouteSync';

const TabRouteSyncProbe = (): null => {
  useComponentTabRouteSync();
  return null;
};

const buildRouter = (
  initialEntries: string[],
  initialIndex = initialEntries.length - 1,
) =>
  createMemoryRouter(
    [
      {
        Component: TabRouteSyncProbe,
        path: '/component-editor/:componentName/:tab',
      },
      {
        Component: TabRouteSyncProbe,
        path: '/component-editor/:componentName',
      },
    ],
    { initialEntries, initialIndex },
  );

const renderAtPath = (path: string) => {
  const router = buildRouter([path]);

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: 'widget-a',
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

describe('useComponentTabRouteSync', () => {
  test('sets the default (metadata) tab when there is no tab segment', () => {
    useEditorUiStore.setState({ activeTab: 'options' });

    renderAtPath('/component-editor/widget-a');

    expect(useEditorUiStore.getState().activeTab).toBe('metadata');
  });

  test('applies a top-level tab slug', () => {
    renderAtPath('/component-editor/widget-a/options');

    expect(useEditorUiStore.getState().activeTab).toBe('options');
  });

  test('maps the "prefabs" slug to the internal "prefab" tab', () => {
    renderAtPath('/component-editor/widget-a/prefabs');

    expect(useEditorUiStore.getState().activeTab).toBe('prefab');
  });

  test('applies a code- slug to both the code tab and its sub-tab', () => {
    renderAtPath('/component-editor/widget-a/code-jsx');

    expect(useEditorUiStore.getState().activeTab).toBe('code');
    expect(useEditorUiStore.getState().codeSubTab).toBe('jsx');
  });

  test('normalizes an invalid tab slug by stripping it from the URL, replacing rather than pushing the correction', async () => {
    const router = createMemoryRouter(
      [
        {
          Component: TabRouteSyncProbe,
          path: '/component-editor/:componentName/:tab',
        },
        {
          Component: TabRouteSyncProbe,
          path: '/component-editor/:componentName',
        },
        { Component: () => null, path: '/start' },
      ],
      {
        initialEntries: ['/start', '/component-editor/widget-a/not-a-real-tab'],
        initialIndex: 1,
      },
    );

    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/component-editor/widget-a'),
    );

    act(() => {
      void router.navigate(-1);
    });

    await waitFor(() => expect(router.state.location.pathname).toBe('/start'));
  });

  test('does not apply the tab until the correct component is actually selected (cold-load ordering)', async () => {
    useEditorStore.setState({ selectedName: null });

    renderAtPath('/component-editor/widget-a/options');

    expect(useEditorUiStore.getState().activeTab).toBe('metadata');

    act(() => {
      useEditorStore.setState({ selectedName: 'widget-a' });
    });

    await waitFor(() =>
      expect(useEditorUiStore.getState().activeTab).toBe('options'),
    );
  });

  test('a POP navigation restores the tab encoded in the previous URL', async () => {
    const router = buildRouter(
      [
        '/component-editor/widget-a/options',
        '/component-editor/widget-a/code-jsx',
      ],
      1,
    );

    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(useEditorUiStore.getState().activeTab).toBe('code'),
    );
    expect(useEditorUiStore.getState().codeSubTab).toBe('jsx');

    act(() => {
      void router.navigate(-1);
    });

    await waitFor(() =>
      expect(useEditorUiStore.getState().activeTab).toBe('options'),
    );
  });
});

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'widget-a',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

describe('useComponentTabRouteSync: change-review jump is not reverted', () => {
  const JumpProbe = ({
    location,
  }: {
    location: ChangeLocation;
  }): ReactElement => {
    useComponentTabRouteSync();
    const { onJump } = useChangeReview();
    const activeTab = useEditorUiStore((state) => state.activeTab);

    return (
      <div>
        <span data-testid="active-tab">{activeTab}</span>
        <button onClick={() => onJump(location)} type="button">
          jump
        </button>
      </div>
    );
  };

  const renderJumpProbe = (location: ChangeLocation, path: string) => {
    const Component = (): ReactElement => <JumpProbe location={location} />;
    const router = createMemoryRouter(
      [
        { Component, path: '/component-editor/:componentName' },
        { Component, path: '/component-editor/:componentName/:tab' },
      ],
      { initialEntries: [path] },
    );

    render(<RouterProvider router={router} />);

    return router;
  };

  test('jumping to a change on another tab lands on that tab and keeps it (the route sync no longer reverts activeTab)', () => {
    useEditorStore.setState({
      dirty: true,
      draft: buildWidget({ displayName: 'Primary' }),
      pristine: buildWidget(),
      selectedName: 'widget-a',
    });
    useEditorUiStore.setState({ activeTab: 'options' });

    const router = renderJumpProbe(
      { fieldKey: 'displayName', tab: 'metadata' },
      '/component-editor/widget-a/options',
    );

    expect(screen.getByTestId('active-tab').textContent).toBe('options');

    act(() => {
      fireEvent.click(screen.getByText('jump'));
    });

    expect(screen.getByTestId('active-tab').textContent).toBe('metadata');
    expect(router.state.location.pathname).toBe('/component-editor/widget-a');
  });
});
