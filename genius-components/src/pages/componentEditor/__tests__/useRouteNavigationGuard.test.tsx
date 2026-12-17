import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import type { ReactElement } from 'react';

import { useEditorStore } from '@/stores/editorStore';
import { useNavigationGuardStore } from '@/stores/navigationGuardStore';
import { useRouteNavigationGuard } from '../useRouteNavigationGuard';

const GuardedPage = (): ReactElement => {
  useRouteNavigationGuard();
  const dirty = useEditorStore((state) => state.dirty);

  return <div>component page — {dirty ? 'dirty' : 'clean'}</div>;
};

const OtherPage = (): ReactElement => <div>other page</div>;

const buildRouter = () =>
  createMemoryRouter(
    [
      { Component: GuardedPage, path: '/component-editor/:name' },
      { Component: GuardedPage, path: '/component-editor/:name/:tab' },
      { Component: OtherPage, path: '/generate' },
    ],
    { initialEntries: ['/component-editor/a'] },
  );

beforeEach(() => {
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
  useNavigationGuardStore.setState({ onCancel: null, pendingAction: null });
});

afterEach(() => {
  cleanup();
});

describe('useRouteNavigationGuard', () => {
  test('navigates freely between components when clean', async () => {
    const router = buildRouter();
    render(<RouterProvider router={router} />);

    act(() => {
      void router.navigate('/component-editor/b');
    });

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/component-editor/b'),
    );
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
  });

  test('blocks a component switch exactly once when dirty, leaving the current location intact', async () => {
    useEditorStore.setState({ dirty: true });
    const router = buildRouter();
    render(<RouterProvider router={router} />);

    act(() => {
      void router.navigate('/component-editor/b');
    });

    await waitFor(() =>
      expect(useNavigationGuardStore.getState().pendingAction).not.toBeNull(),
    );
    expect(router.state.location.pathname).toBe('/component-editor/a');

    act(() => {
      useNavigationGuardStore.getState().cancelPendingAction();
    });

    expect(router.state.location.pathname).toBe('/component-editor/a');
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
  });

  test('proceeding a blocked navigation commits the pending component switch', async () => {
    useEditorStore.setState({ dirty: true });
    const router = buildRouter();
    render(<RouterProvider router={router} />);

    act(() => {
      void router.navigate('/component-editor/b');
    });

    await waitFor(() =>
      expect(useNavigationGuardStore.getState().pendingAction).not.toBeNull(),
    );

    act(() => {
      useNavigationGuardStore.getState().pendingAction?.();
      useNavigationGuardStore.getState().resolvePendingAction();
    });

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/component-editor/b'),
    );
  });

  test('a browser back/forward (POP) navigation is blocked the same way as a PUSH', async () => {
    const router = buildRouter();
    render(<RouterProvider router={router} />);

    await act(async () => {
      await router.navigate('/component-editor/b');
    });
    act(() => {
      useEditorStore.setState({ dirty: true });
    });

    await waitFor(() =>
      expect(screen.getByText(/component page/).textContent).toContain('dirty'),
    );

    act(() => {
      void router.navigate(-1);
    });

    await waitFor(() =>
      expect(useNavigationGuardStore.getState().pendingAction).not.toBeNull(),
    );
    expect(router.state.location.pathname).toBe('/component-editor/b');
  });

  test('does not block a tab-only navigation within the same component even when dirty', async () => {
    useEditorStore.setState({ dirty: true });
    const router = buildRouter();
    render(<RouterProvider router={router} />);

    act(() => {
      void router.navigate('/component-editor/a/options');
    });

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/component-editor/a/options',
      ),
    );
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
  });

  test('still blocks a component switch exactly once when the current URL has a tab segment', async () => {
    useEditorStore.setState({ dirty: true });
    const router = buildRouter();
    render(<RouterProvider router={router} />);

    await act(async () => {
      await router.navigate('/component-editor/a/options');
    });
    act(() => {
      useEditorStore.setState({ dirty: true });
    });

    act(() => {
      void router.navigate('/component-editor/b/options');
    });

    await waitFor(() =>
      expect(useNavigationGuardStore.getState().pendingAction).not.toBeNull(),
    );
    expect(router.state.location.pathname).toBe('/component-editor/a/options');
  });

  test('blocks leaving the component editor entirely for an unrelated route when dirty', async () => {
    useEditorStore.setState({ dirty: true });
    const router = buildRouter();
    render(<RouterProvider router={router} />);

    act(() => {
      void router.navigate('/generate');
    });

    await waitFor(() =>
      expect(useNavigationGuardStore.getState().pendingAction).not.toBeNull(),
    );
    expect(router.state.location.pathname).toBe('/component-editor/a');
  });

  test('treats an encoded slash in the component name as part of one identity, not a path boundary', async () => {
    useEditorStore.setState({ dirty: true });
    const router = createMemoryRouter(
      [
        { Component: GuardedPage, path: '/component-editor/:name' },
        { Component: GuardedPage, path: '/component-editor/:name/:tab' },
      ],
      { initialEntries: ['/component-editor/widget%2Fa'] },
    );
    render(<RouterProvider router={router} />);

    act(() => {
      void router.navigate('/component-editor/widget%2Fa/options');
    });

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/component-editor/widget%2Fa/options',
      ),
    );
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();

    act(() => {
      void router.navigate('/component-editor/widget%2Fb/options');
    });

    await waitFor(() =>
      expect(useNavigationGuardStore.getState().pendingAction).not.toBeNull(),
    );
    expect(router.state.location.pathname).toBe(
      '/component-editor/widget%2Fa/options',
    );
  });
});
