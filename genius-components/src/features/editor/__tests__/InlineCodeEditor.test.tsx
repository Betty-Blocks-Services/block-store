import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  mock,
  test,
  type Mock,
} from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import {
  useEffect,
  useRef,
  type ComponentType,
  type ReactElement,
} from 'react';
import type { DiffEditorProps, EditorProps } from '@monaco-editor/react';

import { flushPendingFieldWrites } from '@/lib/fields';
import { MonacoLeafProvider } from '@/lib/monaco';
import type { LintMessage } from '@/shared/api';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import { CODE_FIELDS } from '../fields';
import { InlineCodeEditor } from '../InlineCodeEditor';
import { LINT_DEBOUNCE_MS } from '../lintMessagesLogic';

interface MockModel {
  getFullModelRange: () => 'full-range';
  getValue: () => string;
}

interface MockEditorInstance {
  addCommand: (keybinding: number, callback: () => void) => void;
  executeEdits: (source: string, edits: unknown[]) => void;
  getModel: () => MockModel | null;
  getValue: () => string;
  layout: () => void;
  onDidBlurEditorText: (callback: () => void) => void;
  onDidChangeModel: (callback: () => void) => void;
  pushUndoStop: () => void;
}

interface MockMonaco {
  editor: {
    setModelMarkers: (
      model: unknown,
      owner: string,
      markers: unknown[],
    ) => void;
  };
  KeyCode: { KeyS: number };
  KeyMod: { CtrlCmd: number };
  languages: {
    json: {
      jsonDefaults: { setDiagnosticsOptions: (options: unknown) => void };
    };
    typescript: {
      javascriptDefaults: {
        setCompilerOptions: (options: unknown) => void;
        setDiagnosticsOptions: (options: unknown) => void;
      };
      JsxEmit: { React: number };
      ModuleKind: { CommonJS: number };
      ModuleResolutionKind: { NodeJs: number };
      ScriptTarget: { ES2020: number };
    };
  };
  MarkerSeverity: { Error: number; Warning: number };
}

interface FakeEditorHarness {
  executeEditsSpy: Mock<(source: string, edits: unknown[]) => void>;
  getSaveCommand: () => (() => void) | undefined;
  getValueImpl: () => string;
  instance: MockEditorInstance;
  layoutSpy: Mock<() => void>;
  model: MockModel | null;
  pushUndoStopSpy: Mock<() => void>;
  setModelMarkersSpy: Mock<
    (model: unknown, owner: string, markers: unknown[]) => void
  >;
}

const createFakeEditorHarness = (initialValue: string): FakeEditorHarness => {
  let saveCommand: (() => void) | undefined;
  const blurHandlers: Array<() => void> = [];
  const modelChangeHandlers: Array<() => void> = [];

  const harness: FakeEditorHarness = {
    executeEditsSpy: mock<(source: string, edits: unknown[]) => void>(() => {}),
    getSaveCommand: () => saveCommand,
    getValueImpl: () => initialValue,
    instance: null as unknown as MockEditorInstance,
    layoutSpy: mock<() => void>(() => {}),
    model: {
      getFullModelRange: () => 'full-range',
      getValue: () => harness.getValueImpl(),
    },
    pushUndoStopSpy: mock<() => void>(() => {}),
    setModelMarkersSpy: mock<
      (model: unknown, owner: string, markers: unknown[]) => void
    >(() => {}),
  };

  harness.instance = {
    addCommand: (_keybinding, callback) => {
      saveCommand = callback;
    },
    executeEdits: (source, edits) => harness.executeEditsSpy(source, edits),
    getModel: () => harness.model,
    getValue: () => harness.getValueImpl(),
    layout: () => harness.layoutSpy(),
    onDidBlurEditorText: (callback) => {
      blurHandlers.push(callback);
    },
    onDidChangeModel: (callback) => {
      modelChangeHandlers.push(callback);
    },
    pushUndoStop: () => harness.pushUndoStopSpy(),
  };

  (harness as unknown as { runBlurHandlers: () => void }).runBlurHandlers =
    () => blurHandlers.forEach((handler) => handler());
  (
    harness as unknown as { runModelChangeHandlers: () => void }
  ).runModelChangeHandlers = () =>
    modelChangeHandlers.forEach((handler) => handler());

  return harness;
};

const createMockMonaco = (harness: FakeEditorHarness): MockMonaco => ({
  editor: {
    setModelMarkers: (model, owner, markers) =>
      harness.setModelMarkersSpy(model, owner, markers),
  },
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
  MarkerSeverity: { Error: 8, Warning: 4 },
});

let currentHarness: FakeEditorHarness | null = null;
let monacoMountCount = 0;

interface MockMonacoEditorProps {
  onChange?: (value: string | undefined) => void;
  onMount?: (editorInstance: MockEditorInstance, monaco: MockMonaco) => void;
  value: string;
}

const MockMonacoEditor = ({
  onChange,
  onMount,
  value,
}: MockMonacoEditorProps): ReactElement => {
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    monacoMountCount += 1;

    const harness = currentHarness;
    if (!harness) return;

    harness.getValueImpl = () => valueRef.current;
    onMount?.(harness.instance, createMockMonaco(harness));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <textarea
      aria-label="code editor"
      onBlur={() =>
        (
          currentHarness as unknown as { runBlurHandlers?: () => void } | null
        )?.runBlurHandlers?.()
      }
      onChange={(event) => onChange?.(event.target.value)}
      value={value}
    />
  );
};

const MonacoEditorStub = MockMonacoEditor as ComponentType<EditorProps>;

const MonacoDiffEditorStub = ((): ReactElement => (
  <div data-testid="diff-stub" />
)) as ComponentType<DiffEditorProps>;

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

interface RenderInlineCodeEditorOptions {
  formatBeforeSave?: (value: string) => Promise<string>;
  isVisible?: boolean;
  readonly?: boolean;
}

const InlineCodeEditorHost = ({
  formatBeforeSave,
  isVisible,
  readonly,
}: RenderInlineCodeEditorOptions): ReactElement => {
  const draft = useEditorStore((state) => state.draft);
  if (!draft) throw new Error('seedStore must be called before rendering');

  return (
    <MonacoLeafProvider
      value={{
        MonacoDiffEditor: MonacoDiffEditorStub,
        MonacoEditor: MonacoEditorStub,
      }}
    >
      <InlineCodeEditor
        draft={draft}
        fieldKey="jss"
        formatBeforeSave={formatBeforeSave}
        isVisible={isVisible}
        language="javascript"
        readonly={readonly}
        title="JSS"
      />
    </MonacoLeafProvider>
  );
};

const renderInlineCodeEditor = (
  options: RenderInlineCodeEditorOptions = {},
): ReturnType<typeof render> => render(<InlineCodeEditorHost {...options} />);

interface InlineCodeEditorFieldHostProps {
  fieldKey: 'jss' | 'jsx';
  lintField?: (fieldKey: string, source: string) => Promise<LintMessage[]>;
  readonly?: boolean;
}

const InlineCodeEditorFieldHost = ({
  fieldKey,
  lintField,
  readonly,
}: InlineCodeEditorFieldHostProps): ReactElement => {
  const draft = useEditorStore((state) => state.draft);
  if (!draft) throw new Error('seedStore must be called before rendering');

  const field = CODE_FIELDS.find((codeField) => codeField.key === fieldKey);
  if (!field) throw new Error(`unknown field ${fieldKey}`);

  return (
    <MonacoLeafProvider
      value={{
        MonacoDiffEditor: MonacoDiffEditorStub,
        MonacoEditor: MonacoEditorStub,
      }}
    >
      <InlineCodeEditor
        draft={draft}
        fieldKey={field.key}
        language={field.language}
        lintField={lintField}
        readonly={readonly}
        title={field.title}
      />
    </MonacoLeafProvider>
  );
};

const seedStore = (draft: Widget, pristine: Widget = draft): void => {
  useEditorStore.setState({
    dirty: JSON.stringify(pristine) !== JSON.stringify(draft),
    draft,
    pristine,
    selectedName: draft.name,
  });
};

beforeEach(() => {
  currentHarness = createFakeEditorHarness('{}');
  monacoMountCount = 0;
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
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
  currentHarness = null;
  document.body.style.overflow = '';
});

describe('InlineCodeEditor mount wiring', () => {
  test('registers a save command and a blur handler, and applies markers for a valid value', () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');
    harness.getValueImpl = () => '{}';

    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor();

    expect(harness.getSaveCommand()).toBeInstanceOf(Function);
    expect(harness.setModelMarkersSpy).toHaveBeenCalledWith(
      harness.model,
      'widget-validation',
      [],
    );
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('InlineCodeEditor validation markers', () => {
  test('an invalid jss value shows an error banner and reports it to monaco', () => {
    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor();

    const textbox = screen.getByLabelText('code editor');
    fireEvent.change(textbox, { target: { value: '{ theme => (' } });

    expect(screen.getByRole('status')).toBeDefined();
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');
    expect(harness.setModelMarkersSpy).toHaveBeenLastCalledWith(
      harness.model,
      'widget-validation',
      expect.arrayContaining([
        expect.objectContaining({ message: expect.any(String) }),
      ]),
    );
  });
});

describe('InlineCodeEditor debounced commit', () => {
  test('a valid change commits to the editor store 300ms after typing stops', () => {
    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor();

    const textbox = screen.getByLabelText('code editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '{"a":1}' } });

    expect(useEditorStore.getState().draft?.jss).toBe('{}');

    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(useEditorStore.getState().draft?.jss).toBe('{"a":1}');
  });
});

describe('InlineCodeEditor blur flush', () => {
  test('blurring the editor flushes a pending debounced change immediately', () => {
    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor();

    const textbox = screen.getByLabelText('code editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '{"a":1}' } });
    fireEvent.blur(textbox);

    expect(useEditorStore.getState().draft?.jss).toBe('{"a":1}');
  });
});

describe('InlineCodeEditor pendingFieldWrites integration', () => {
  test('flushPendingFieldWrites drains a pending debounced change without a blur (store-level keyboard save)', () => {
    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor();

    const textbox = screen.getByLabelText('code editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '{"a":1}' } });

    expect(useEditorStore.getState().draft?.jss).toBe('{}');

    act(() => {
      flushPendingFieldWrites();
    });

    expect(useEditorStore.getState().draft?.jss).toBe('{"a":1}');
  });

  test('flushPendingFieldWrites is a no-op when nothing is pending', () => {
    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor();

    expect(() => flushPendingFieldWrites()).not.toThrow();
    expect(useEditorStore.getState().draft?.jss).toBe('{}');
  });
});

describe('InlineCodeEditor cmd+s save', () => {
  test('formatBeforeSave rewriting the value edits the model and commits the formatted text', async () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');
    harness.getValueImpl = () => '{"a":1}';

    seedStore(buildWidget({ jss: '{"a":1}' }));

    const formatBeforeSave = mock<(value: string) => Promise<string>>(() =>
      Promise.resolve('{"a": 1}'),
    );

    renderInlineCodeEditor({ formatBeforeSave, readonly: false });

    const saveCommand = harness.getSaveCommand();
    if (!saveCommand) throw new Error('save command not registered');

    await act(async () => {
      saveCommand();
    });

    expect(formatBeforeSave).toHaveBeenCalledWith('{"a":1}');
    expect(harness.executeEditsSpy).toHaveBeenCalledWith('', [
      {
        forceMoveMarkers: true,
        range: 'full-range',
        text: '{"a": 1}',
      },
    ]);
    expect(harness.pushUndoStopSpy).toHaveBeenCalledTimes(1);
    expect(useEditorStore.getState().draft?.jss).toBe('{"a": 1}');
  });

  test('without formatBeforeSave, saving commits the live value without editing the model', async () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');
    harness.getValueImpl = () => '{"a":1}';

    seedStore(buildWidget({ jss: '{"a":1}' }));

    renderInlineCodeEditor({ readonly: false });

    const saveCommand = harness.getSaveCommand();
    if (!saveCommand) throw new Error('save command not registered');

    await act(async () => {
      saveCommand();
    });

    expect(harness.executeEditsSpy).not.toHaveBeenCalled();
    expect(useEditorStore.getState().draft?.jss).toBe('{"a":1}');
  });

  test('when readonly, cmd+s is a no-op that never commits or edits the model', async () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');
    harness.getValueImpl = () => '{"a":1}';

    seedStore(buildWidget({ jss: '{"a":1}' }));

    renderInlineCodeEditor({ readonly: true });

    const saveCommand = harness.getSaveCommand();
    if (!saveCommand) throw new Error('save command not registered');

    await act(async () => {
      saveCommand();
    });

    expect(harness.executeEditsSpy).not.toHaveBeenCalled();
    expect(harness.pushUndoStopSpy).not.toHaveBeenCalled();
    expect(useEditorStore.getState().draft?.jss).toBe('{"a":1}');
  });
});

describe('InlineCodeEditor diff view', () => {
  test('a diff focus request opens the diff pane and detaches the live editor refs', () => {
    const draft = buildWidget({ jss: '{"a":1}' });
    const pristine = buildWidget({ jss: '{}' });
    seedStore(draft, pristine);

    renderInlineCodeEditor();

    expect(screen.getByLabelText('code editor')).toBeDefined();

    act(() => {
      useEditorUiStore
        .getState()
        .requestFocus({ fieldKey: 'jss', openDiff: true, tab: 'code' });
    });

    expect(screen.getByText('diff vs last save')).toBeDefined();
    expect(screen.getByTestId('diff-stub')).toBeDefined();
    expect(screen.queryByLabelText('code editor')).toBeNull();
  });

  test('when the draft resyncs to pristine while diffing, the view falls back to edit', () => {
    const draft = buildWidget({ jss: '{"a":1}' });
    const pristine = buildWidget({ jss: '{}' });
    seedStore(draft, pristine);

    renderInlineCodeEditor();

    fireEvent.click(screen.getByRole('tab', { name: 'Diff' }));
    expect(screen.getByTestId('diff-stub')).toBeDefined();

    act(() => {
      useEditorStore.setState({ pristine: { ...pristine, jss: draft.jss } });
    });

    expect(screen.queryByTestId('diff-stub')).toBeNull();
    expect(screen.getByLabelText('code editor')).toBeDefined();
  });

  test('once diffing has detached the live refs, further external edits and a save no-op safely', async () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');

    const draft = buildWidget({ jss: '{"a":1}' });
    const pristine = buildWidget({ jss: '{}' });
    seedStore(draft, pristine);

    renderInlineCodeEditor();

    const saveCommand = harness.getSaveCommand();
    if (!saveCommand) throw new Error('save command not registered');

    act(() => {
      useEditorUiStore
        .getState()
        .requestFocus({ fieldKey: 'jss', openDiff: true, tab: 'code' });
    });

    expect(screen.getByTestId('diff-stub')).toBeDefined();

    act(() => {
      useEditorStore.setState({ draft: { ...draft, jss: '{"b":2}' } });
    });

    expect(useEditorStore.getState().draft?.jss).toBe('{"b":2}');

    await act(async () => {
      saveCommand();
    });

    expect(harness.executeEditsSpy).not.toHaveBeenCalled();
  });
});

describe('InlineCodeEditor non-diffable variant', () => {
  test('renders without the Edit/Diff switch and never opens a diff pane', () => {
    seedStore(buildWidget({ jss: '{"a":1}' }), buildWidget({ jss: '{}' }));

    const InlineCodeEditorHostNonDiffable = (): ReactElement => {
      const draft = useEditorStore((state) => state.draft);
      if (!draft) throw new Error('seedStore must be called before rendering');

      return (
        <MonacoLeafProvider
          value={{
            MonacoDiffEditor: MonacoDiffEditorStub,
            MonacoEditor: MonacoEditorStub,
          }}
        >
          <InlineCodeEditor
            diffable={false}
            draft={draft}
            fieldKey="jss"
            language="javascript"
            title="JSS"
          />
        </MonacoLeafProvider>
      );
    };

    render(<InlineCodeEditorHostNonDiffable />);

    expect(
      screen.queryByRole('tablist', { name: 'Edit or Diff view' }),
    ).toBeNull();
    expect(screen.getByLabelText('code editor')).toBeDefined();
  });
});

describe('InlineCodeEditor fullscreen', () => {
  test('toggling fullscreen locks body scroll; Escape and unmount both restore it', () => {
    seedStore(buildWidget({ jss: '{}' }));

    const { unmount } = renderInlineCodeEditor();

    expect(document.body.style.overflow).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    expect(document.body.style.overflow).toBe('hidden');
    expect(
      screen.getByRole('button', { name: 'Exit fullscreen' }),
    ).toBeDefined();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.body.style.overflow).toBe('');
    expect(screen.getByRole('button', { name: 'Fullscreen' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('InlineCodeEditor field switch (no remount)', () => {
  test('switching fieldKey swaps the shown value and resets errors without remounting the editor', () => {
    const draft = buildWidget({ jss: '{ theme => (', jsx: '<div />' });
    const pristine = buildWidget({ jss: '{}', jsx: '<span />' });
    seedStore(draft, pristine);

    const { rerender } = render(<InlineCodeEditorFieldHost fieldKey="jss" />);

    expect(screen.getByRole('status')).toBeDefined();
    expect(monacoMountCount).toBe(1);
    const editorNodeBefore = screen.getByLabelText('code editor');

    rerender(<InlineCodeEditorFieldHost fieldKey="jsx" />);

    expect(screen.getByDisplayValue('<div />')).toBe(editorNodeBefore);
    expect(monacoMountCount).toBe(1);
    expect(screen.queryByRole('status')).toBeNull();
  });

  test('a pending debounced edit on the old field flushes there only, never leaking into the new field', () => {
    const draft = buildWidget({ jss: '{}', jsx: '<div />' });
    const pristine = buildWidget({ jss: '{}', jsx: '<div />' });
    seedStore(draft, pristine);

    const { rerender } = render(<InlineCodeEditorFieldHost fieldKey="jss" />);

    jest.useFakeTimers();
    const textbox = screen.getByLabelText('code editor');
    fireEvent.change(textbox, { target: { value: '{"a":1}' } });

    expect(useEditorStore.getState().draft?.jss).toBe('{}');

    rerender(<InlineCodeEditorFieldHost fieldKey="jsx" />);

    expect(useEditorStore.getState().draft?.jss).toBe('{"a":1}');
    expect(useEditorStore.getState().draft?.jsx).toBe('<div />');
    expect(screen.getByDisplayValue('<div />')).toBeDefined();
  });

  test('switching fieldKey away from an open diff view falls back to edit for the new field', () => {
    const draft = buildWidget({ jss: '{"a":1}', jsx: '<div />' });
    const pristine = buildWidget({ jss: '{}', jsx: '<div />' });
    seedStore(draft, pristine);

    const { rerender } = render(<InlineCodeEditorFieldHost fieldKey="jss" />);

    fireEvent.click(screen.getByRole('tab', { name: 'Diff' }));
    expect(screen.getByTestId('diff-stub')).toBeDefined();

    rerender(<InlineCodeEditorFieldHost fieldKey="jsx" />);

    expect(screen.queryByTestId('diff-stub')).toBeNull();
    expect(screen.getByDisplayValue('<div />')).toBeDefined();
  });
});

describe('InlineCodeEditor marker/model-swap notification', () => {
  test('a model-swap notification re-applies markers for the field now showing, not the one at mount', () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');

    const draft = buildWidget({ jss: '{ theme => (', jsx: '<div />' });
    const pristine = buildWidget({ jss: '{}', jsx: '<span />' });
    seedStore(draft, pristine);

    const { rerender } = render(<InlineCodeEditorFieldHost fieldKey="jss" />);
    expect(screen.getByRole('status')).toBeDefined();

    rerender(<InlineCodeEditorFieldHost fieldKey="jsx" />);
    harness.setModelMarkersSpy.mockClear();

    act(() => {
      (
        harness as unknown as { runModelChangeHandlers: () => void }
      ).runModelChangeHandlers();
    });

    expect(harness.setModelMarkersSpy).toHaveBeenLastCalledWith(
      harness.model,
      'widget-validation',
      [],
    );
  });
});

describe('InlineCodeEditor live value read failures', () => {
  test('a throwing getValue() during render is swallowed and the editor keeps working', () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');

    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor();

    harness.getValueImpl = () => {
      throw new Error('boom');
    };

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));

    expect(
      screen.getByRole('button', { name: 'Exit fullscreen' }),
    ).toBeDefined();
  });
});

describe('InlineCodeEditor isVisible reshow layout', () => {
  test('does not layout while mounted hidden, then lays out once when isVisible flips to true', () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');

    seedStore(buildWidget({ jss: '{}' }));

    const { rerender } = renderInlineCodeEditor({ isVisible: false });

    expect(harness.layoutSpy).not.toHaveBeenCalled();

    rerender(<InlineCodeEditorHost isVisible />);

    expect(harness.layoutSpy).toHaveBeenCalledTimes(1);
  });

  test('does not layout again on a subsequent render while still visible', () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');

    seedStore(buildWidget({ jss: '{}' }));

    const { rerender } = renderInlineCodeEditor({ isVisible: true });

    rerender(<InlineCodeEditorHost isVisible />);

    expect(harness.layoutSpy).not.toHaveBeenCalled();
  });
});

describe('InlineCodeEditor isVisible fullscreen release', () => {
  test('exits fullscreen and releases the body scroll lock when isVisible becomes false', () => {
    seedStore(buildWidget({ jss: '{}' }));

    const { rerender } = renderInlineCodeEditor({ isVisible: true });

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<InlineCodeEditorHost isVisible={false} />);

    expect(document.body.style.overflow).toBe('');
    expect(screen.getByRole('button', { name: 'Fullscreen' })).toBeDefined();
  });

  test('staying visible while toggling fullscreen off and on keeps the normal lock behavior', () => {
    seedStore(buildWidget({ jss: '{}' }));

    renderInlineCodeEditor({ isVisible: true });

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Exit fullscreen' }));
    expect(document.body.style.overflow).toBe('');
  });
});

describe('InlineCodeEditor lint integration', () => {
  test('lint messages from the injected linter surface in the banner and as lint markers', async () => {
    jest.useFakeTimers();
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');

    seedStore(buildWidget());
    const lintField = mock(
      (): Promise<LintMessage[]> =>
        Promise.resolve([
          {
            column: 7,
            endColumn: 12,
            endLine: 1,
            line: 1,
            message: "'label' is assigned a value but never used.",
            ruleId: 'no-unused-vars',
            severity: 1,
          },
        ]),
    );

    render(
      <InlineCodeEditorFieldHost
        fieldKey="jsx"
        lintField={lintField}
        readonly={false}
      />,
    );

    await act(async () => {
      jest.advanceTimersByTime(LINT_DEBOUNCE_MS);
    });

    expect(lintField).toHaveBeenCalledWith('jsx', '<div />');
    expect(screen.getByRole('status').textContent).toContain(
      "'label' is assigned a value but never used. (no-unused-vars)",
    );
    expect(harness.setModelMarkersSpy).toHaveBeenLastCalledWith(
      harness.model,
      'widget-lint',
      [
        {
          endColumn: 12,
          endLineNumber: 1,
          message:
            "'label' is assigned a value but never used. (no-unused-vars)",
          severity: 4,
          startColumn: 7,
          startLineNumber: 1,
        },
      ],
    );
  });

  test('a non-lintable field never calls the linter', async () => {
    jest.useFakeTimers();
    seedStore(buildWidget());
    const lintField = mock((): Promise<LintMessage[]> => Promise.resolve([]));

    render(
      <InlineCodeEditorFieldHost
        fieldKey="jss"
        lintField={lintField}
        readonly={false}
      />,
    );

    await act(async () => {
      jest.advanceTimersByTime(LINT_DEBOUNCE_MS);
    });

    expect(lintField).not.toHaveBeenCalled();
  });

  test('when readonly, the linter is never called', async () => {
    jest.useFakeTimers();
    seedStore(buildWidget());
    const lintField = mock((): Promise<LintMessage[]> => Promise.resolve([]));

    render(
      <InlineCodeEditorFieldHost
        fieldKey="jsx"
        lintField={lintField}
        readonly={true}
      />,
    );

    await act(async () => {
      jest.advanceTimersByTime(LINT_DEBOUNCE_MS);
    });

    expect(lintField).not.toHaveBeenCalled();
  });
});
