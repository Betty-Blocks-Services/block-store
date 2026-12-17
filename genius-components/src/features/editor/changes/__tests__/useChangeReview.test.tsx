import { type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { createMemoryRouter, MemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { isReadonly } from '@/lib/api';
import type { ChangeLocation, EditorTab } from '@/lib/changes';
import { useDependencyStatusStore } from '@/stores/dependencyStatusStore';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import { makeWidget } from '../fixtures';
import { useChangeReview } from '../useChangeReview';

const BASE_PARAMS: WidgetParam[] = [
  { default: 'Click me', label: 'Label', name: 'label', type: 'variable' },
  { label: 'Icon', name: 'icon', type: 'variable' },
  { label: 'Disabled', name: 'disabled', type: 'toggle', value: false },
];

const BASE_CATEGORIES: WidgetOptionsCategory[] = [
  { expanded: false, label: 'Behavior', members: ['disabled'] },
];

const basePristine: Widget = makeWidget({
  displayName: 'Button',
  name: 'button',
  optionsCategories: JSON.stringify(BASE_CATEGORIES),
  params: JSON.stringify(BASE_PARAMS),
});

const setWidgets = (pristine: Widget, draft: Widget): void => {
  useEditorStore.setState({
    dirty: JSON.stringify(pristine) !== JSON.stringify(draft),
    draft,
    pristine,
    selectedName: pristine.name,
    switchCount: useEditorStore.getState().switchCount + 1,
  });
};

const findGroup = (
  groups: ReturnType<typeof useChangeReview>['groups'],
  tab: EditorTab,
) => groups.find((group) => group.tab === tab);

const wrapper = ({ children }: { children: ReactNode }): ReactElement => (
  <MemoryRouter initialEntries={['/component-editor/button/options']}>
    {children}
  </MemoryRouter>
);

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
  useDependencyStatusStore.setState({ statuses: {} });
});

afterEach(() => {
  cleanup();
});

describe('useChangeReview: tree shape', () => {
  test('no draft or pristine yields no groups, no issues, and a zero count', () => {
    const { result } = renderHook(() => useChangeReview(), { wrapper });

    expect(result.current.groups).toEqual([]);
    expect(result.current.issues).toEqual([]);
    expect(result.current.count).toBe(0);
  });

  test('a metadata field change surfaces as a modified item in the metadata group', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });
    const metadataGroup = findGroup(result.current.groups, 'metadata');

    expect(metadataGroup?.items).toHaveLength(1);
    expect(metadataGroup?.items[0]).toMatchObject({
      kind: 'modified',
      label: 'displayName',
    });
    expect(result.current.count).toBe(1);
  });

  test('adding a keyed option surfaces as an added item in the options group', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify([
        ...BASE_PARAMS,
        { name: 'tooltip', type: 'variable' },
      ]),
    };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });
    const optionsGroup = findGroup(result.current.groups, 'options');

    expect(optionsGroup?.items).toHaveLength(1);
    expect(optionsGroup?.items[0].kind).toBe('added');
  });

  test('removing a keyed option surfaces as a removed item in the options group', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify(
        BASE_PARAMS.filter((param) => param.name !== 'icon'),
      ),
    };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });
    const optionsGroup = findGroup(result.current.groups, 'options');

    expect(optionsGroup?.items).toHaveLength(1);
    expect(optionsGroup?.items[0]).toMatchObject({
      kind: 'removed',
      label: 'icon (variable)',
    });
  });

  test('modifying a keyed option surfaces as a modified item with a child diff', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify(
        BASE_PARAMS.map((param) =>
          param.name === 'label' ? { ...param, default: 'Submit' } : param,
        ),
      ),
    };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });
    const optionsGroup = findGroup(result.current.groups, 'options');
    const item = optionsGroup?.items[0];
    const defaultChild = item?.children?.find(
      (child) => child.label === 'default',
    );

    expect(item?.kind).toBe('modified');
    expect(defaultChild).toMatchObject({
      next: 'Submit',
      previous: 'Click me',
    });
  });

  test('moving an option into a category surfaces as a moved item', () => {
    const draft = {
      ...basePristine,
      optionsCategories: JSON.stringify(
        BASE_CATEGORIES.map((category) =>
          category.label === 'Behavior'
            ? { ...category, members: ['disabled', 'icon'] }
            : category,
        ),
      ),
    };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });
    const optionsGroup = findGroup(result.current.groups, 'options');

    expect(optionsGroup?.items).toHaveLength(1);
    expect(optionsGroup?.items[0]).toMatchObject({
      kind: 'moved',
      label: 'icon · Ungrouped → Behavior',
    });
  });
});

describe('useChangeReview: memoization', () => {
  test('groups and issues keep the same reference across a re-render when store state is unchanged', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    const { rerender, result } = renderHook(() => useChangeReview(), {
      wrapper,
    });
    const firstGroups = result.current.groups;
    const firstIssues = result.current.issues;

    rerender();

    expect(result.current.groups).toBe(firstGroups);
    expect(result.current.issues).toBe(firstIssues);
  });

  test('groups reference changes once the draft actually changes', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });
    const firstGroups = result.current.groups;

    act(() => {
      useEditorStore.getState().setDraftField('displayName', 'Other Button');
    });

    expect(result.current.groups).not.toBe(firstGroups);
  });
});

describe('useChangeReview: revert dispatch wiring', () => {
  test('onRevertGroup delegates to the editor store revertGroup for the given tab', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    act(() => {
      result.current.onRevertGroup('metadata');
    });

    expect(useEditorStore.getState().draft?.displayName).toBe('Button');
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('onRevertTarget delegates to the editor store revertTarget for a field target', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    act(() => {
      result.current.onRevertTarget({ fieldKey: 'displayName', kind: 'field' });
    });

    expect(useEditorStore.getState().draft?.displayName).toBe('Button');
  });

  test('onDiscardAll delegates to the editor store discard', () => {
    const draft = {
      ...basePristine,
      params: JSON.stringify([
        ...BASE_PARAMS,
        { name: 'tooltip', type: 'variable' },
      ]),
    };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    act(() => {
      result.current.onDiscardAll();
    });

    expect(useEditorStore.getState().draft).toEqual(basePristine);
    expect(useEditorStore.getState().dirty).toBe(false);
  });

  test('onSaveAll delegates to the editor store save without throwing', () => {
    const draft = { ...basePristine, displayName: 'Primary Button' };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    expect(() => result.current.onSaveAll()).not.toThrow();
  });
});

describe('useChangeReview: validation-summary integration', () => {
  test('a jss syntax error surfaces as an issue and is reflected in the code group error count', () => {
    const draft = { ...basePristine, jss: '{ theme => (' };
    setWidgets(basePristine, draft);

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    expect(result.current.issues).toContainEqual(
      expect.objectContaining({
        id: 'error:jss:0',
        kind: 'error',
        location: { fieldKey: 'jss', tab: 'code' },
      }),
    );

    const codeGroup = findGroup(result.current.groups, 'code');
    expect(codeGroup?.errorCount).toBeGreaterThan(0);
  });

  test('a dependency load failure for a listed package surfaces as an issue', () => {
    const draft = {
      ...basePristine,
      dependencies: JSON.stringify([
        { label: 'left-pad', package: 'left-pad' },
      ]),
    };
    setWidgets(basePristine, draft);
    useDependencyStatusStore.setState({
      statuses: { 'left-pad': { message: 'boom', status: 'failed' } },
    });

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    expect(result.current.issues).toContainEqual(
      expect.objectContaining({
        id: 'dependency-failure:left-pad',
        kind: 'error',
        message: 'boom',
      }),
    );
  });

  test('a dependency failure for a package that was removed from the draft is dropped', () => {
    setWidgets(basePristine, { ...basePristine });
    useDependencyStatusStore.setState({
      statuses: { 'left-pad': { message: 'boom', status: 'failed' } },
    });

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    expect(
      result.current.issues.some((issue) =>
        issue.id.startsWith('dependency-failure'),
      ),
    ).toBe(false);
  });
});

describe('useChangeReview: focus / jump wiring', () => {
  test('onJump requests focus immediately then clears it after the debounce window', async () => {
    setWidgets(basePristine, {
      ...basePristine,
      displayName: 'Primary Button',
    });

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    act(() => {
      result.current.onJump({ fieldKey: 'displayName', tab: 'metadata' });
    });

    expect(useEditorUiStore.getState().focusRequest).toMatchObject({
      fieldKey: 'displayName',
      tab: 'metadata',
    });

    await waitFor(
      () => expect(useEditorUiStore.getState().focusRequest).toBeNull(),
      { timeout: 500 },
    );
  });

  test('onOpenCodeDiff requests focus with openDiff and revealLine set', () => {
    setWidgets(basePristine, { ...basePristine, jss: '{ theme => (' });

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    act(() => {
      result.current.onOpenCodeDiff({ fieldKey: 'jss', tab: 'code' }, 12);
    });

    expect(useEditorUiStore.getState().focusRequest).toMatchObject({
      fieldKey: 'jss',
      openDiff: true,
      revealLine: 12,
      tab: 'code',
    });
  });
});

describe('useChangeReview: saveDisabled', () => {
  test('saveDisabled is true under the readonly test environment while dirty', () => {
    expect(isReadonly).toBe(true);
    setWidgets(basePristine, {
      ...basePristine,
      displayName: 'Primary Button',
    });

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    expect(result.current.saveDisabled).toBe(true);
  });

  test('saveDisabled is true under the readonly test environment while clean', () => {
    expect(isReadonly).toBe(true);
    setWidgets(basePristine, { ...basePristine });

    const { result } = renderHook(() => useChangeReview(), { wrapper });

    expect(result.current.saveDisabled).toBe(true);
  });
});

describe('useChangeReview: jump drives the tab URL', () => {
  const JumpHarness = ({
    location,
    open = false,
  }: {
    location: ChangeLocation;
    open?: boolean;
  }): ReactElement => {
    const { onJump, onOpenCodeDiff } = useChangeReview();

    return (
      <button
        onClick={() => (open ? onOpenCodeDiff(location) : onJump(location))}
        type="button"
      >
        jump
      </button>
    );
  };

  const renderJumpHarness = (element: ReactElement, initialPath: string) => {
    const Component = (): ReactElement => element;
    const router = createMemoryRouter(
      [
        { Component, path: '/component-editor/:componentName' },
        { Component, path: '/component-editor/:componentName/:tab' },
      ],
      { initialEntries: [initialPath] },
    );

    render(<RouterProvider router={router} />);

    return router;
  };

  test('onJump navigates (replacing) to the target tab so the route sync cannot revert it', () => {
    setWidgets(basePristine, {
      ...basePristine,
      displayName: 'Primary Button',
    });

    const router = renderJumpHarness(
      <JumpHarness location={{ fieldKey: 'displayName', tab: 'metadata' }} />,
      '/component-editor/button/options',
    );

    act(() => {
      fireEvent.click(screen.getByText('jump'));
    });

    expect(router.state.location.pathname).toBe('/component-editor/button');
    expect(useEditorUiStore.getState().activeTab).toBe('metadata');
  });

  test('onOpenCodeDiff navigates to the code sub-tab slug matching the field', () => {
    setWidgets(basePristine, { ...basePristine, jss: '{ theme => ({}) }' });

    const router = renderJumpHarness(
      <JumpHarness location={{ fieldKey: 'jss', tab: 'code' }} open />,
      '/component-editor/button/options',
    );

    act(() => {
      fireEvent.click(screen.getByText('jump'));
    });

    expect(router.state.location.pathname).toBe(
      '/component-editor/button/code-jss',
    );
    expect(useEditorUiStore.getState().focusRequest).toMatchObject({
      fieldKey: 'jss',
      openDiff: true,
      tab: 'code',
    });
  });
});
