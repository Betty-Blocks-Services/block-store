import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { act, cleanup, renderHook } from '@testing-library/react';
import { MemoryRouter, NavigationType } from 'react-router';
import type { ReactNode } from 'react';

import { isReadonly } from '@/lib/api';
import { createLocationRecorder } from '@/lib/routing/locationRecorder';
import { LocationProbe } from '@/lib/routing/locationProbe';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import { useUiStore } from '@/stores/uiStore';
import { useWidgetStore } from '@/stores/widgetStore';
import type { Widget } from '@/shared';
import type { Command } from '../commandRegistry';
import { useCommands } from '../useCommands';

const locationRecorder = createLocationRecorder();

const makeTestWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div></div>',
  metadata: '{}',
  name: 'button',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

const findCommand = (commands: Command[], id: string): Command | undefined =>
  commands.find((command) => command.id === id);

const renderUseCommands = () =>
  renderHook(() => useCommands(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={['/component-editor/button']}>
        {children}
        <LocationProbe recorder={locationRecorder} />
      </MemoryRouter>
    ),
  });

beforeEach(() => {
  locationRecorder.current = null;

  useWidgetStore.setState({ hasLoaded: true, isLoading: false, widgets: [] });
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
  useUiStore.setState({ theme: 'light' });
});

afterEach(() => {
  cleanup();
});

describe('useCommands: widget commands', () => {
  test('a widget without a displayName falls back to its name as the title', () => {
    useWidgetStore.setState({ widgets: [makeTestWidget({ name: 'button' })] });

    const { result } = renderUseCommands();
    const command = findCommand(result.current, 'widget:button');

    expect(command).toMatchObject({
      keywords: ['button', '', 'component'],
      section: 'Components',
      subtitle: 'component · button',
      title: 'button',
    });
  });

  test('a widget with a displayName uses it as the title, keeping the name as a keyword', () => {
    useWidgetStore.setState({
      widgets: [
        makeTestWidget({ displayName: 'Button', name: 'button-internal' }),
      ],
    });

    const { result } = renderUseCommands();
    const command = findCommand(result.current, 'widget:button-internal');

    expect(command?.title).toBe('Button');
    expect(command?.keywords).toContain('button-internal');
  });

  test('running a widget command selects it via the router, pushing rather than replacing', () => {
    useWidgetStore.setState({ widgets: [makeTestWidget({ name: 'button' })] });

    const { result } = renderUseCommands();

    act(() => {
      findCommand(result.current, 'widget:button')?.run();
    });

    expect(locationRecorder.current?.location.pathname).toBe(
      '/component-editor/button',
    );
    expect(locationRecorder.current?.navigationType).toBe(NavigationType.Push);
  });
});

describe('useCommands: navigation commands', () => {
  test('tab and view navigation commands are disabled when there is no draft', () => {
    const { result } = renderUseCommands();

    expect(findCommand(result.current, 'nav:options')?.enabled).toBe(false);
    expect(findCommand(result.current, 'nav:changes')?.enabled).toBe(false);
  });

  test('tab and view navigation commands are enabled once a draft exists', () => {
    useEditorStore.setState({
      draft: makeTestWidget(),
      selectedName: 'button',
    });

    const { result } = renderUseCommands();

    expect(findCommand(result.current, 'nav:options')?.enabled).toBe(true);
    expect(findCommand(result.current, 'nav:changes')?.enabled).toBe(true);
  });

  test('running a non-code tab command activates the tab and navigates without a code sub-tab, replacing rather than pushing', () => {
    useEditorStore.setState({
      draft: makeTestWidget(),
      selectedName: 'button',
    });

    const { result } = renderUseCommands();

    act(() => {
      findCommand(result.current, 'nav:options')?.run();
    });

    expect(useEditorUiStore.getState().activeTab).toBe('options');
    expect(locationRecorder.current?.location.pathname).toBe(
      '/component-editor/button/options',
    );
    expect(locationRecorder.current?.navigationType).toBe(
      NavigationType.Replace,
    );
  });

  test('running the code tab command carries the current code sub-tab along', () => {
    useEditorStore.setState({
      draft: makeTestWidget(),
      selectedName: 'button',
    });
    useEditorUiStore.setState({ codeSubTab: 'jsx' });

    const { result } = renderUseCommands();

    act(() => {
      findCommand(result.current, 'nav:code')?.run();
    });

    expect(useEditorUiStore.getState().activeTab).toBe('code');
    expect(locationRecorder.current?.location.pathname).toBe(
      '/component-editor/button/code-jsx',
    );
  });

  test('running a right-pane view command switches the right pane view', () => {
    useEditorStore.setState({
      draft: makeTestWidget(),
      selectedName: 'button',
    });

    const { result } = renderUseCommands();

    act(() => {
      findCommand(result.current, 'nav:changes')?.run();
    });

    expect(useEditorUiStore.getState().rightPaneView).toBe('changes');
  });
});

describe('useCommands: action commands', () => {
  test('the toggle-theme command is always present and names the theme it will switch to', () => {
    useUiStore.setState({ theme: 'light' });

    const { result } = renderUseCommands();

    expect(findCommand(result.current, 'action:toggle-theme')?.title).toBe(
      'Toggle theme (switch to dark)',
    );
  });

  test('running toggle-theme flips the theme', () => {
    useUiStore.setState({ theme: 'light' });

    const { result } = renderUseCommands();

    act(() => {
      findCommand(result.current, 'action:toggle-theme')?.run();
    });

    expect(useUiStore.getState().theme).toBe('dark');
  });

  test('save and discard commands are absent while the draft is clean', () => {
    useEditorStore.setState({ dirty: false });

    const { result } = renderUseCommands();

    expect(findCommand(result.current, 'action:save')).toBeUndefined();
    expect(findCommand(result.current, 'action:discard')).toBeUndefined();
  });

  test('save and discard commands appear while the draft is dirty, with save disabled under the readonly test environment', () => {
    expect(isReadonly).toBe(true);
    useEditorStore.setState({ dirty: true });

    const { result } = renderUseCommands();

    expect(findCommand(result.current, 'action:save')?.enabled).toBe(false);
    expect(
      findCommand(result.current, 'action:discard')?.enabled,
    ).toBeUndefined();
  });

  test('running save invokes the editor store save action without throwing', () => {
    useEditorStore.setState({
      dirty: true,
      draft: makeTestWidget({ displayName: 'Edited' }),
      pristine: makeTestWidget(),
    });

    const { result } = renderUseCommands();

    expect(() =>
      findCommand(result.current, 'action:save')?.run(),
    ).not.toThrow();
  });

  test('running discard delegates to the editor store discard action', () => {
    useEditorStore.setState({
      dirty: true,
      draft: makeTestWidget({ displayName: 'Edited' }),
      pristine: makeTestWidget(),
    });

    const { result } = renderUseCommands();

    act(() => {
      findCommand(result.current, 'action:discard')?.run();
    });

    expect(useEditorStore.getState().dirty).toBe(false);
    expect(useEditorStore.getState().draft?.displayName).toBeUndefined();
  });
});

describe('useCommands: memoization', () => {
  test('returns a stable reference across a re-render when nothing it depends on changed', () => {
    useWidgetStore.setState({ widgets: [makeTestWidget({ name: 'button' })] });

    const { rerender, result } = renderUseCommands();
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });

  test('returns a new reference once the widget list changes', () => {
    useWidgetStore.setState({ widgets: [makeTestWidget({ name: 'button' })] });

    const { result } = renderUseCommands();
    const first = result.current;

    act(() => {
      useWidgetStore.setState({
        widgets: [
          makeTestWidget({ name: 'button' }),
          makeTestWidget({ name: 'card' }),
        ],
      });
    });

    expect(result.current).not.toBe(first);
  });
});
