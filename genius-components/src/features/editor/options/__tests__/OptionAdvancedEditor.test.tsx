import {
  useEffect,
  type ComponentType,
  type MutableRefObject,
  type ReactElement,
} from 'react';
import type { EditorProps } from '@monaco-editor/react';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  mock,
  test,
} from 'bun:test';
import { act, cleanup, render, screen } from '@testing-library/react';

import { MonacoLeafProvider } from '@/lib/monaco';
import type { OptionObject } from '@/lib/options/normalizedOptions';
import {
  OptionAdvancedEditor,
  type OptionAdvancedEditorProps,
} from '../OptionAdvancedEditor';

interface FakeMonaco {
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
}

interface FakeEditorInstance {
  getModel: () => null;
  getValue: () => string;
  onDidBlurEditorText: (callback: () => void) => void;
}

interface StubMonacoEditorProps {
  onChange: (value: string | undefined) => void;
  onMount: (editorInstance: FakeEditorInstance, monaco: FakeMonaco) => void;
  value: string;
}

let latestProps: StubMonacoEditorProps | null = null;
let latestBlurCallback: (() => void) | null = null;

const buildFakeMonaco = (): FakeMonaco => ({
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
});

const buildFakeEditor = (): FakeEditorInstance => ({
  getModel: () => null,
  getValue: () => latestProps?.value ?? '',
  onDidBlurEditorText: (callback) => {
    latestBlurCallback = callback;
  },
});

const StubMonacoEditor = (
  props: StubMonacoEditorProps,
): ReactElement | null => {
  latestProps = props;

  useEffect(() => {
    props.onMount(buildFakeEditor(), buildFakeMonaco());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stub mirrors Monaco's real onMount contract: fires once on mount, never re-fires on prop changes
  }, []);

  return null;
};

const MonacoEditorStub = StubMonacoEditor as ComponentType<EditorProps>;

const renderAdvancedEditor = (
  props: OptionAdvancedEditorProps,
): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoEditor: MonacoEditorStub }}>
      <OptionAdvancedEditor {...props} />
    </MonacoLeafProvider>,
  );

beforeEach(() => {
  latestProps = null;
  latestBlurCallback = null;
  jest.useFakeTimers();
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe('OptionAdvancedEditor serialize-in', () => {
  test('shows the value pretty-printed as JSON on initial render', async () => {
    const value: OptionObject = { description: 'a', label: 'b' };
    await renderAdvancedEditor({ onChange: mock((): void => {}), value });

    expect(latestProps?.value).toBe(JSON.stringify(value, null, 2));
  });
});

describe('OptionAdvancedEditor commit pipeline', () => {
  test('a valid object-JSON change commits once, 300ms after the last keystroke', async () => {
    const onChange = mock((): void => {});
    await renderAdvancedEditor({ onChange, value: {} });

    act(() => latestProps?.onChange(JSON.stringify({ foo: 'bar' })));
    expect(onChange).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(300));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ foo: 'bar' });
  });

  test('invalid JSON shows a status banner with a red-border frame and never commits', async () => {
    const onChange = mock((): void => {});
    const { container } = await renderAdvancedEditor({ onChange, value: {} });

    act(() => latestProps?.onChange('{bad'));

    expect(screen.getByRole('status')).toBeDefined();
    expect(container.querySelector('.border-danger')).not.toBeNull();

    act(() => jest.advanceTimersByTime(300));

    expect(onChange).not.toHaveBeenCalled();
  });

  test('valid but non-object JSON is rejected without committing', async () => {
    const onChange = mock((): void => {});
    await renderAdvancedEditor({ onChange, value: {} });

    act(() => latestProps?.onChange('[1,2]'));
    act(() => jest.advanceTimersByTime(300));

    expect(onChange).not.toHaveBeenCalled();
  });

  test('blurring the editor flushes the pending commit immediately, without waiting for the timer', async () => {
    const onChange = mock((): void => {});
    await renderAdvancedEditor({ onChange, value: {} });

    act(() => latestProps?.onChange(JSON.stringify({ a: 1 })));
    act(() => latestBlurCallback?.());

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ a: 1 });
  });
});

describe('OptionAdvancedEditor external value resync', () => {
  test('a value prop change that differs from the last emission resets the text and clears errors', async () => {
    const { rerender } = await renderAdvancedEditor({
      onChange: mock((): void => {}),
      value: { a: 1 },
    });

    act(() => latestProps?.onChange('{bad'));
    expect(screen.getByRole('status')).toBeDefined();

    rerender(
      <MonacoLeafProvider value={{ MonacoEditor: MonacoEditorStub }}>
        <OptionAdvancedEditor
          onChange={mock((): void => {})}
          value={{ a: 2 }}
        />
      </MonacoLeafProvider>,
    );

    expect(latestProps?.value).toBe(JSON.stringify({ a: 2 }, null, 2));
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('OptionAdvancedEditor flushRef wiring', () => {
  test('exposes a flush function while mounted and clears it on unmount', async () => {
    const flushRef: MutableRefObject<(() => void) | undefined> = {
      current: undefined,
    };

    const { unmount } = await renderAdvancedEditor({
      flushRef,
      onChange: mock((): void => {}),
      value: {},
    });

    expect(typeof flushRef.current).toBe('function');

    unmount();

    expect(flushRef.current).toBeUndefined();
  });
});
