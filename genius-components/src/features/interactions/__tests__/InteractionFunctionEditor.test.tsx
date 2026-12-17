import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  test,
  type Mock,
} from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useEffect, type ComponentType, type ReactElement } from 'react';
import type { DiffEditorProps, EditorProps } from '@monaco-editor/react';

import { MonacoLeafProvider } from '@/lib/monaco';
import {
  InteractionFunctionEditor,
  type InteractionFunctionEditorProps,
} from '../InteractionFunctionEditor';

interface MockEditorInstance {
  layout: () => void;
}

interface FakeEditorHarness {
  layoutSpy: Mock<() => void>;
}

const createFakeEditorHarness = (): FakeEditorHarness => ({
  layoutSpy: mock<() => void>(() => {}),
});

let currentHarness: FakeEditorHarness | null = null;
let lastEditorOptions: Record<string, unknown> | undefined;

interface MockMonacoEditorProps {
  onChange?: (value: string | undefined) => void;
  onMount?: (editorInstance: MockEditorInstance) => void;
  options?: Record<string, unknown>;
  value: string;
}

const MockMonacoEditor = ({
  onChange,
  onMount,
  options,
  value,
}: MockMonacoEditorProps): ReactElement => {
  lastEditorOptions = options;

  useEffect(() => {
    const harness = currentHarness;
    if (!harness) return;

    onMount?.({ layout: () => harness.layoutSpy() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <textarea
      aria-label="code editor"
      onChange={(event) => onChange?.(event.target.value)}
      value={value}
    />
  );
};

const MonacoEditorStub = MockMonacoEditor as ComponentType<EditorProps>;

const MonacoDiffEditorStub = ((): ReactElement => (
  <div data-testid="diff-stub" />
)) as ComponentType<DiffEditorProps>;

const renderInteractionFunctionEditor = (
  props: Partial<InteractionFunctionEditorProps> = {},
): ReturnType<typeof render> => {
  const defaultProps: InteractionFunctionEditorProps = {
    onChange: () => {},
    pristineValue: '',
    value: '',
    ...props,
  };

  return render(
    <MonacoLeafProvider
      value={{
        MonacoDiffEditor: MonacoDiffEditorStub,
        MonacoEditor: MonacoEditorStub,
      }}
    >
      <InteractionFunctionEditor {...defaultProps} />
    </MonacoLeafProvider>,
  );
};

beforeEach(() => {
  currentHarness = createFakeEditorHarness();
  lastEditorOptions = undefined;
});

afterEach(() => {
  cleanup();
  currentHarness = null;
});

describe('InteractionFunctionEditor edit view', () => {
  test('renders the function label and forwards edits via onChange', () => {
    const onChange = mock<(value: string) => void>(() => {});

    renderInteractionFunctionEditor({ onChange, value: 'return 1;' });

    expect(screen.getByText('function')).toBeDefined();

    const textbox = screen.getByLabelText('code editor');
    fireEvent.change(textbox, { target: { value: 'return 2;' } });

    expect(onChange).toHaveBeenCalledWith('return 2;');
  });

  test('passes readonly through to the editor options', () => {
    renderInteractionFunctionEditor({ readonly: true });

    expect(lastEditorOptions?.readOnly).toBe(true);

    renderInteractionFunctionEditor({ readonly: false });

    expect(lastEditorOptions?.readOnly).toBe(false);
  });
});

describe('InteractionFunctionEditor diff view', () => {
  test('the Diff tab is disabled and titled when the function is unchanged', () => {
    renderInteractionFunctionEditor({
      pristineValue: 'return 1;',
      value: 'return 1;',
    });

    const diffTab = screen.getByRole('tab', { name: 'Diff' });
    expect(diffTab).toHaveProperty('disabled', true);
    expect(diffTab.getAttribute('title')).toBe('Function matches last save');
  });

  test('switching to Diff shows the delta counts and the diff editor', () => {
    renderInteractionFunctionEditor({
      pristineValue: 'a',
      value: 'a\nb',
    });

    const diffTab = screen.getByRole('tab', { name: 'Diff' });
    expect(diffTab).toHaveProperty('disabled', false);
    expect(diffTab.getAttribute('title')).toBeNull();

    fireEvent.click(diffTab);

    expect(screen.getByText('diff vs last save')).toBeDefined();
    expect(screen.getByText('+1')).toBeDefined();
    expect(screen.getByText('−0')).toBeDefined();
    expect(screen.getByTestId('diff-stub')).toBeDefined();
    expect(screen.queryByLabelText('code editor')).toBeNull();
  });

  test('resyncing to match pristine while diffing falls back to the edit view', () => {
    const { rerender } = renderInteractionFunctionEditor({
      pristineValue: 'a',
      value: 'a\nb',
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Diff' }));
    expect(screen.getByTestId('diff-stub')).toBeDefined();

    rerender(
      <MonacoLeafProvider
        value={{
          MonacoDiffEditor: MonacoDiffEditorStub,
          MonacoEditor: MonacoEditorStub,
        }}
      >
        <InteractionFunctionEditor
          onChange={() => {}}
          pristineValue="a\nb"
          value="a\nb"
        />
      </MonacoLeafProvider>,
    );

    expect(screen.queryByTestId('diff-stub')).toBeNull();
    expect(screen.getByLabelText('code editor')).toBeDefined();
  });
});

describe('InteractionFunctionEditor fullscreen', () => {
  test('toggling fullscreen moves focus to the frame and Escape restores prior focus', () => {
    const AnchorHost = (): ReactElement => (
      <div>
        <input aria-label="anchor" />
        <MonacoLeafProvider
          value={{
            MonacoDiffEditor: MonacoDiffEditorStub,
            MonacoEditor: MonacoEditorStub,
          }}
        >
          <InteractionFunctionEditor
            onChange={() => {}}
            pristineValue=""
            value=""
          />
        </MonacoLeafProvider>
      </div>
    );

    render(<AnchorHost />);

    const anchor = screen.getByLabelText('anchor');
    anchor.focus();
    expect(document.activeElement).toBe(anchor);

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));

    expect(
      screen.getByRole('button', { name: 'Exit fullscreen' }),
    ).toBeDefined();
    expect(document.activeElement).not.toBe(anchor);

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(screen.getByRole('button', { name: 'Fullscreen' })).toBeDefined();
    expect(document.activeElement).toBe(anchor);
  });

  test('clicking the fullscreen toggle again exits fullscreen', () => {
    renderInteractionFunctionEditor();

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    expect(
      screen.getByRole('button', { name: 'Exit fullscreen' }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Exit fullscreen' }));
    expect(screen.getByRole('button', { name: 'Fullscreen' })).toBeDefined();
  });

  test('a non-Escape keydown while fullscreen is a no-op', () => {
    renderInteractionFunctionEditor();

    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));
    fireEvent.keyDown(window, { key: 'Enter' });

    expect(
      screen.getByRole('button', { name: 'Exit fullscreen' }),
    ).toBeDefined();
  });
});

describe('InteractionFunctionEditor isVisible layout', () => {
  test('lays out once when isVisible flips from false to true', () => {
    const harness = currentHarness;
    if (!harness) throw new Error('harness not seeded');

    const { rerender } = renderInteractionFunctionEditor({
      isVisible: false,
    });

    expect(harness.layoutSpy).not.toHaveBeenCalled();

    rerender(
      <MonacoLeafProvider
        value={{
          MonacoDiffEditor: MonacoDiffEditorStub,
          MonacoEditor: MonacoEditorStub,
        }}
      >
        <InteractionFunctionEditor
          isVisible
          onChange={() => {}}
          pristineValue=""
          value=""
        />
      </MonacoLeafProvider>,
    );

    expect(harness.layoutSpy).toHaveBeenCalledTimes(1);
  });
});
