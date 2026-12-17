import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { useEditorStore } from '@/stores/editorStore';
import { useWidgetStore } from '@/stores/widgetStore';
import type { Widget } from '@/shared';
import { useComponentRouteSelection } from '../useComponentRouteSelection';

const RouteSelectionProbe = (): null => {
  useComponentRouteSelection();
  return null;
};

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

const buildRouter = (
  initialEntries: string[],
  initialIndex = initialEntries.length - 1,
) =>
  createMemoryRouter(
    [
      {
        Component: RouteSelectionProbe,
        path: '/component-editor/:componentName',
      },
      { Component: RouteSelectionProbe, path: '/component-editor' },
    ],
    { initialEntries, initialIndex },
  );

const renderAtPath = (path: string) => {
  const router = buildRouter([path]);

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  useWidgetStore.setState({
    hasLoaded: true,
    isLoading: false,
    widgets: [buildWidget(), buildWidget({ name: 'widget-b' })],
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

describe('useComponentRouteSelection', () => {
  test('selects the widget matching the route param', () => {
    renderAtPath('/component-editor/widget-a');

    expect(useEditorStore.getState().selectedName).toBe('widget-a');
  });

  test('does nothing before the widget list has loaded even once (cold-load ordering)', () => {
    useWidgetStore.setState({ hasLoaded: false, widgets: [] });

    const router = renderAtPath('/component-editor/widget-a');

    expect(router.state.location.pathname).toBe('/component-editor/widget-a');
    expect(useEditorStore.getState().selectedName).toBeNull();
  });

  test('selects once the widget list arrives after a cold load', async () => {
    useWidgetStore.setState({ hasLoaded: false, widgets: [] });

    renderAtPath('/component-editor/widget-a');

    expect(useEditorStore.getState().selectedName).toBeNull();

    act(() => {
      useWidgetStore.setState({
        hasLoaded: true,
        widgets: [buildWidget(), buildWidget({ name: 'widget-b' })],
      });
    });

    await waitFor(() =>
      expect(useEditorStore.getState().selectedName).toBe('widget-a'),
    );
  });

  test('redirects to /component-editor for an unknown component name', async () => {
    const router = renderAtPath('/component-editor/does-not-exist');

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/component-editor'),
    );
    expect(useEditorStore.getState().selectedName).toBeNull();
  });

  test('settles unselected without a premature redirect when the name is still unresolved mid cold-load', async () => {
    useWidgetStore.setState({ hasLoaded: false, widgets: [] });

    const router = renderAtPath('/component-editor/does-not-exist');

    expect(router.state.location.pathname).toBe(
      '/component-editor/does-not-exist',
    );

    act(() => {
      useWidgetStore.setState({
        hasLoaded: true,
        widgets: [buildWidget(), buildWidget({ name: 'widget-b' })],
      });
    });

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/component-editor'),
    );
    expect(useEditorStore.getState().selectedName).toBeNull();
  });

  test('does nothing when there is no component name param', () => {
    const router = renderAtPath('/component-editor');

    expect(router.state.location.pathname).toBe('/component-editor');
    expect(useEditorStore.getState().selectedName).toBeNull();
  });

  test('a POP navigation that changes the param is followed when the list is already loaded', async () => {
    const router = buildRouter(
      ['/component-editor/widget-a', '/component-editor/widget-b'],
      1,
    );

    render(<RouterProvider router={router} />);

    await waitFor(() =>
      expect(useEditorStore.getState().selectedName).toBe('widget-b'),
    );

    act(() => {
      void router.navigate(-1);
    });

    await waitFor(() =>
      expect(useEditorStore.getState().selectedName).toBe('widget-a'),
    );
  });
});
