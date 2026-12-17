import { useEffect, type ComponentType, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { EditorProps } from '@monaco-editor/react';
import { createMemoryRouter, NavigationType } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { MonacoLeafProvider } from '@/lib/monaco';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { ChangeGroup, EditorTab } from '@/lib/changes';
import type { Widget } from '@/shared';
import type { ValidationIssue } from '../changes/computeValidationSummary';
import type { ChangeReviewState } from '../changes/useChangeReview';
import { EditorPane, type EditorPaneProps } from '../EditorPane';

const NullMonacoEditor = (() => null) as ComponentType<EditorProps>;

let monacoMountCount = 0;

const MountCountingMonacoEditor = ((): ReactElement => {
  useEffect(() => {
    monacoMountCount += 1;
  }, []);

  return <div data-testid="mount-counting-editor" />;
}) as ComponentType<EditorProps>;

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

const buildGroup = (tab: EditorTab, count: number): ChangeGroup => ({
  aggregateKinds: [],
  codeHunks: [],
  count,
  errorCount: 0,
  items: [],
  tab,
  warningCount: 0,
});

const buildIssue = (
  overrides: Partial<ValidationIssue> = {},
): ValidationIssue => ({
  id: 'issue-1',
  kind: 'error',
  location: { fieldKey: 'jsx', tab: 'code' },
  message: 'Something is wrong',
  ...overrides,
});

const buildChangeReview = (
  overrides: Partial<ChangeReviewState> = {},
): ChangeReviewState => ({
  count: 0,
  groups: [],
  issues: [],
  onDiscardAll: mock(() => {}),
  onJump: mock(() => {}),
  onOpenCodeDiff: mock(() => {}),
  onRevertGroup: mock(() => {}),
  onRevertTarget: mock(() => {}),
  onSaveAll: mock(() => {}),
  saveDisabled: false,
  ...overrides,
});

const seedStore = (widget: Widget | null): void => {
  useEditorStore.setState({
    dirty: false,
    draft: widget,
    pristine: widget,
    selectedName: widget?.name ?? null,
  });
};

interface RenderEditorPaneOptions {
  monacoEditor?: ComponentType<EditorProps>;
}

const renderEditorPane = (
  props: EditorPaneProps,
  { monacoEditor = NullMonacoEditor }: RenderEditorPaneOptions = {},
) => {
  const router = createMemoryRouter(
    [
      {
        Component: () => (
          <MonacoLeafProvider value={{ MonacoEditor: monacoEditor }}>
            <EditorPane {...props} />
          </MonacoLeafProvider>
        ),
        path: '*',
      },
    ],
    { initialEntries: ['/component-editor/Button'] },
  );

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  monacoMountCount = 0;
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
});

afterEach(() => {
  cleanup();
});

describe('EditorPane empty state', () => {
  test('shows a placeholder when there is no draft', () => {
    seedStore(null);

    renderEditorPane({ changeReview: buildChangeReview() });

    expect(screen.getByText('Select a component to edit')).toBeDefined();
  });
});

describe('EditorPane tabs', () => {
  test('renders all six tabs and the active (metadata) tab panel', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderEditorPane({ changeReview: buildChangeReview() });

    const mainTabs = screen.getAllByRole('tab').slice(0, 6);
    expect(mainTabs.map((tab) => tab.textContent)).toEqual([
      'Metadata',
      'Code',
      'Options',
      'Data',
      'Prefab',
      'Example',
    ]);
    expect(screen.getByText('<Button />')).toBeDefined();
  });

  test('selecting a tab clears the focus request, sets the active tab, and navigates (replacing, not pushing)', () => {
    const widget = buildWidget();
    seedStore(widget);
    useEditorUiStore.setState({
      focusRequest: { fieldKey: 'category', tab: 'metadata' },
    });

    const router = renderEditorPane({ changeReview: buildChangeReview() });

    fireEvent.click(screen.getByRole('tab', { name: 'Data' }));

    expect(useEditorUiStore.getState().activeTab).toBe('data');
    expect(useEditorUiStore.getState().focusRequest).toBeNull();
    expect(router.state.location.pathname).toBe(
      '/component-editor/Button/data',
    );
    expect(router.state.historyAction).toBe(NavigationType.Replace);
    expect(screen.getByText('No triggers yet')).toBeDefined();
    expect(screen.getByText('<Button />')).toBeDefined();
    expect(screen.getByTestId('tab-panel-metadata').className).toContain(
      'hidden',
    );
    expect(screen.getByTestId('tab-panel-data').className).not.toContain(
      'hidden',
    );
  });

  test('selecting the code tab includes the current codeSubTab in the navigation slug', () => {
    const widget = buildWidget();
    seedStore(widget);
    useEditorUiStore.setState({ codeSubTab: 'jsx' });

    const router = renderEditorPane({ changeReview: buildChangeReview() });

    fireEvent.click(screen.getByRole('tab', { name: 'Code' }));

    expect(router.state.location.pathname).toBe(
      '/component-editor/Button/code-jsx',
    );
  });

  test('shows a severity dot for tabs with changes or issues', () => {
    const widget = buildWidget();
    seedStore(widget);

    const changeReview = buildChangeReview({
      groups: [buildGroup('code', 2)],
      issues: [
        buildIssue({ location: { fieldKey: 'category', tab: 'metadata' } }),
      ],
    });

    renderEditorPane({ changeReview });

    const tabs = screen.getAllByRole('tab');
    const codeTab = tabs.find((tab) => tab.textContent?.startsWith('Code'));
    const metadataTab = tabs.find((tab) =>
      tab.textContent?.startsWith('Metadata'),
    );
    const optionsTab = tabs.find((tab) =>
      tab.textContent?.startsWith('Options'),
    );

    if (!codeTab || !metadataTab || !optionsTab) {
      throw new Error('expected all editor tabs to be rendered');
    }

    expect(codeTab.querySelector('[role="img"]')).toBeTruthy();
    expect(metadataTab.querySelector('[role="img"]')).toBeTruthy();
    expect(optionsTab.querySelector('[role="img"]')).toBeNull();
  });
});

describe('EditorPane draft switching', () => {
  test('changing the draft name clears the focus request and remounts the active panel', () => {
    const widgetA = buildWidget({ icon: 'ButtonIcon', name: 'Button' });
    seedStore(widgetA);
    useEditorUiStore.setState({
      focusRequest: { fieldKey: 'category', tab: 'metadata' },
    });

    renderEditorPane({ changeReview: buildChangeReview() });

    fireEvent.click(
      screen.getByRole('button', { name: 'Change icon (ButtonIcon)' }),
    );
    expect(screen.getByAltText('CheckboxIcon')).toBeDefined();

    const widgetB = buildWidget({ name: 'Card' });
    act(() => {
      useEditorStore.setState({ draft: widgetB, pristine: widgetB });
    });

    expect(useEditorUiStore.getState().focusRequest).toBeNull();
    expect(screen.queryByAltText('CheckboxIcon')).toBeNull();
    expect(screen.getByText('<Card />')).toBeDefined();
  });
});

describe('EditorPane main-tab panel persistence', () => {
  test('the code, metadata, options, data, prefab and example panels stay mounted (hidden, not removed) while inactive', () => {
    const widget = buildWidget();
    seedStore(widget);
    useEditorUiStore.setState({ activeTab: 'code' });

    renderEditorPane(
      { changeReview: buildChangeReview() },
      { monacoEditor: MountCountingMonacoEditor },
    );

    const baselineMountCount = monacoMountCount;
    expect(baselineMountCount).toBeGreaterThan(0);

    (
      ['Metadata', 'Options', 'Prefab', 'Example', 'Data', 'Code'] as const
    ).forEach((tabName) => {
      fireEvent.click(screen.getByRole('tab', { name: tabName }));
      expect(monacoMountCount).toBe(baselineMountCount);
    });

    expect(screen.getByTestId('tab-panel-code')).toBeDefined();
    expect(screen.getByTestId('tab-panel-metadata')).toBeDefined();
    expect(screen.getByTestId('tab-panel-options')).toBeDefined();
    expect(screen.getByTestId('tab-panel-data')).toBeDefined();
    expect(screen.getByTestId('tab-panel-prefab')).toBeDefined();
    expect(screen.getByTestId('tab-panel-example')).toBeDefined();
  });

  test('switching away from and back to the options tab does not remount its advanced JSON editor', () => {
    const widget = buildWidget({
      params: JSON.stringify([{ name: 'alpha', type: 'string' }]),
    });
    seedStore(widget);
    useEditorUiStore.setState({ activeTab: 'options' });

    renderEditorPane(
      { changeReview: buildChangeReview() },
      { monacoEditor: MountCountingMonacoEditor },
    );

    const baselineMountCount = monacoMountCount;
    expect(baselineMountCount).toBeGreaterThan(0);
    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'alpha');

    fireEvent.click(screen.getByRole('tab', { name: 'Data' }));
    expect(screen.getByTestId('tab-panel-options').className).toContain(
      'hidden',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Options' }));

    expect(monacoMountCount).toBe(baselineMountCount);
    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'alpha');
  });
});
