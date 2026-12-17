import { useEffect, type ComponentType, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { EditorProps } from '@monaco-editor/react';
import { createMemoryRouter, NavigationType } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { MonacoLeafProvider } from '@/lib/monaco';
import { useDependencyStatusStore } from '@/stores/dependencyStatusStore';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import type { ValidationIssue } from '../changes/computeValidationSummary';
import { CodeTab, type CodeTabProps } from '../CodeTab';

const NullMonacoEditor = (() => null) as ComponentType<EditorProps>;

let monacoMountCount = 0;

const MountCountingMonacoEditor = ((): ReactElement => {
  useEffect(() => {
    monacoMountCount += 1;
  }, []);

  return <div data-testid="mount-counting-editor" />;
}) as ComponentType<EditorProps>;

let layoutCallCount = 0;

interface LayoutSpyingEditorProps {
  onMount?: (
    editorInstance: {
      addCommand: () => void;
      getModel: () => null;
      getValue: () => string;
      layout: () => void;
      onDidBlurEditorText: () => void;
      onDidChangeModel: () => void;
    },
    monaco: {
      editor: { setModelMarkers: () => void };
      KeyCode: { KeyS: number };
      KeyMod: { CtrlCmd: number };
      languages: {
        json: { jsonDefaults: { setDiagnosticsOptions: () => void } };
        typescript: {
          javascriptDefaults: {
            setCompilerOptions: () => void;
            setDiagnosticsOptions: () => void;
          };
          JsxEmit: { React: number };
          ModuleKind: { CommonJS: number };
          ModuleResolutionKind: { NodeJs: number };
          ScriptTarget: { ES2020: number };
        };
      };
      MarkerSeverity: { Error: number };
    },
  ) => void;
}

const LayoutSpyingMonacoEditor = (({
  onMount,
}: LayoutSpyingEditorProps): ReactElement => {
  useEffect(() => {
    onMount?.(
      {
        addCommand: () => {},
        getModel: () => null,
        getValue: () => '',
        layout: () => {
          layoutCallCount += 1;
        },
        onDidBlurEditorText: () => {},
        onDidChangeModel: () => {},
      },
      {
        editor: { setModelMarkers: () => {} },
        KeyCode: { KeyS: 49 },
        KeyMod: { CtrlCmd: 2048 },
        languages: {
          json: { jsonDefaults: { setDiagnosticsOptions: () => {} } },
          typescript: {
            javascriptDefaults: {
              setCompilerOptions: () => {},
              setDiagnosticsOptions: () => {},
            },
            JsxEmit: { React: 2 },
            ModuleKind: { CommonJS: 1 },
            ModuleResolutionKind: { NodeJs: 2 },
            ScriptTarget: { ES2020: 7 },
          },
        },
        MarkerSeverity: { Error: 8 },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div data-testid="layout-spying-editor" />;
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

const buildIssue = (
  overrides: Partial<ValidationIssue> = {},
): ValidationIssue => ({
  id: 'issue-1',
  kind: 'error',
  location: { fieldKey: 'jsx', tab: 'code' },
  message: 'Something is wrong',
  ...overrides,
});

const seedStore = (widget: Widget, pristine: Widget = widget): void => {
  useEditorStore.setState({
    dirty: false,
    draft: widget,
    pristine,
    selectedName: widget.name,
  });
};

interface RenderCodeTabOptions {
  monacoEditor?: ComponentType<EditorProps>;
}

const renderCodeTab = (
  props: CodeTabProps,
  { monacoEditor = NullMonacoEditor }: RenderCodeTabOptions = {},
) => {
  const router = createMemoryRouter(
    [
      {
        Component: () => (
          <MonacoLeafProvider value={{ MonacoEditor: monacoEditor }}>
            <CodeTab {...props} />
          </MonacoLeafProvider>
        ),
        path: '*',
      },
    ],
    { initialEntries: ['/component-editor/Button/code-jss'] },
  );

  render(<RouterProvider router={router} />);

  return router;
};

beforeEach(() => {
  monacoMountCount = 0;
  layoutCallCount = 0;
  useEditorStore.setState({
    dirty: false,
    draft: null,
    pristine: null,
    selectedName: null,
    switchCount: 0,
  });
  useEditorUiStore.setState({
    activeTab: 'code',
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

describe('CodeTab sub-tab options', () => {
  test('renders one segment per CODE_FIELD plus Packages', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderCodeTab({ draft: widget, issues: [] });

    const tabs = screen.getAllByRole('tab', { name: /^(?!Edit|Diff)/ });
    const labels = tabs.map((tab) => tab.textContent);

    expect(labels).toEqual(['JSS', 'JSX', 'Packages']);
  });
});

describe('CodeTab severity indicators', () => {
  test('shows a status dot next to a sub-tab whose field has diverged and has an issue', () => {
    const draft = buildWidget({ jss: '{"a":1}' });
    const pristine = buildWidget({ jss: '{}' });
    seedStore(draft, pristine);

    const issues = [
      buildIssue({
        id: 'jss-error',
        location: { fieldKey: 'jss', tab: 'code' },
      }),
    ];

    renderCodeTab({ draft, issues });

    const jssTab = screen
      .getAllByRole('tab')
      .find((tab) => tab.textContent?.startsWith('JSS'));
    if (!jssTab) {
      throw new Error('expected a JSS tab to be rendered');
    }

    expect(jssTab.querySelector('[role="img"]')).toBeTruthy();

    const jsxTab = screen
      .getAllByRole('tab')
      .find((tab) => tab.textContent?.startsWith('JSX'));
    if (!jsxTab) {
      throw new Error('expected a JSX tab to be rendered');
    }

    expect(jsxTab.querySelector('[role="img"]')).toBeNull();
  });

  test('shows a status dot next to Packages when dependencies diverged', () => {
    const draft = buildWidget({
      dependencies: JSON.stringify([{ package: 'lodash' }]),
    });
    const pristine = buildWidget({ dependencies: '[]' });
    seedStore(draft, pristine);

    renderCodeTab({ draft, issues: [] });

    const packagesTab = screen
      .getAllByRole('tab')
      .find((tab) => tab.textContent?.startsWith('Packages'));
    if (!packagesTab) {
      throw new Error('expected a Packages tab to be rendered');
    }

    expect(packagesTab.querySelector('[role="img"]')).toBeTruthy();
  });
});

describe('CodeTab sub-tab selection', () => {
  test('selecting JSX sets codeSubTab and navigates to it, replacing rather than pushing', () => {
    const widget = buildWidget();
    seedStore(widget);

    const router = renderCodeTab({ draft: widget, issues: [] });

    fireEvent.click(screen.getByRole('tab', { name: 'JSX' }));

    expect(useEditorUiStore.getState().codeSubTab).toBe('jsx');
    expect(router.state.location.pathname).toBe(
      '/component-editor/Button/code-jsx',
    );
    expect(router.state.historyAction).toBe(NavigationType.Replace);
  });

  test('selecting Packages renders PackagesEditor instead of the field editor', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderCodeTab({ draft: widget, issues: [] });

    fireEvent.click(screen.getByRole('tab', { name: 'Packages' }));

    expect(useEditorUiStore.getState().codeSubTab).toBe('packages');
    expect(screen.getByText('No packages yet')).toBeDefined();
  });
});

describe('CodeTab sub-tab persistence', () => {
  test('switching between JSS and JSX does not remount the underlying code editor', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderCodeTab(
      { draft: widget, issues: [] },
      { monacoEditor: MountCountingMonacoEditor },
    );

    expect(monacoMountCount).toBe(1);

    fireEvent.click(screen.getByRole('tab', { name: 'JSX' }));

    expect(monacoMountCount).toBe(1);
  });

  test('switching to Packages and back does not remount the JSS/JSX editor or the package JSON editor', () => {
    const widget = buildWidget({
      dependencies: JSON.stringify([
        { label: 'Chart.js', package: 'chart.js@4.4.0' },
      ]),
    });
    seedStore(widget);

    renderCodeTab(
      { draft: widget, issues: [] },
      { monacoEditor: MountCountingMonacoEditor },
    );

    expect(monacoMountCount).toBe(1);

    fireEvent.click(screen.getByRole('tab', { name: 'Packages' }));
    fireEvent.click(screen.getByLabelText('Expand chart.js@4.4.0'));

    expect(monacoMountCount).toBe(2);

    fireEvent.click(screen.getByRole('tab', { name: 'JSS' }));

    expect(monacoMountCount).toBe(2);

    fireEvent.click(screen.getByRole('tab', { name: 'Packages' }));

    expect(monacoMountCount).toBe(2);
    expect(screen.getByText('chart.js@4.4.0 · json')).toBeDefined();
  });
});

describe('CodeTab isVisible plumbing', () => {
  test('switching to Packages and back re-lays-out the JSS/JSX editor via isVisible, not on the initial mount', () => {
    const widget = buildWidget();
    seedStore(widget);

    renderCodeTab(
      { draft: widget, issues: [] },
      { monacoEditor: LayoutSpyingMonacoEditor },
    );

    expect(layoutCallCount).toBe(0);

    fireEvent.click(screen.getByRole('tab', { name: 'Packages' }));

    expect(layoutCallCount).toBe(0);

    fireEvent.click(screen.getByRole('tab', { name: 'JSS' }));

    expect(layoutCallCount).toBe(1);
  });
});

describe('CodeTab focus requests', () => {
  test('a focus request for dependencies switches the sub-tab to packages', () => {
    const widget = buildWidget();
    seedStore(widget);
    useEditorUiStore.setState({
      focusRequest: { fieldKey: 'dependencies', tab: 'code' },
    });

    renderCodeTab({ draft: widget, issues: [] });

    expect(useEditorUiStore.getState().codeSubTab).toBe('packages');
    expect(screen.getByText('No packages yet')).toBeDefined();
  });
});
