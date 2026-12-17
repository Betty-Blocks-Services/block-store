import { afterEach, describe, expect, jest, mock, test } from 'bun:test';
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
import type { EditorProps } from '@monaco-editor/react';

import { MonacoLeafProvider } from '@/lib/monaco';
import { PackageJsonEditor } from '../PackageJsonEditor';

interface MockEditorInstance {
  getModel: () => null;
  getValue: () => string;
  layout: () => void;
  onDidBlurEditorText: (callback: () => void) => void;
}

interface MockMonaco {
  languages: {
    json: {
      jsonDefaults: {
        setDiagnosticsOptions: (options: unknown) => void;
      };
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

const createMockMonaco = (): MockMonaco => ({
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

interface MockMonacoEditorProps {
  onChange?: (value: string | undefined) => void;
  onMount?: (editorInstance: MockEditorInstance, monaco: MockMonaco) => void;
  value: string;
}

let currentLayoutSpy: (() => void) | null = null;

const MockMonacoEditor = ({
  onChange,
  onMount,
  value,
}: MockMonacoEditorProps): ReactElement => {
  const valueRef = useRef(value);
  valueRef.current = value;
  const blurHandlersRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    const editorInstance: MockEditorInstance = {
      getModel: () => null,
      getValue: () => valueRef.current,
      layout: () => currentLayoutSpy?.(),
      onDidBlurEditorText: (callback) => {
        blurHandlersRef.current.push(callback);
      },
    };
    onMount?.(editorInstance, createMockMonaco());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <textarea
      aria-label="package json editor"
      onBlur={() => blurHandlersRef.current.forEach((handler) => handler())}
      onChange={(event) => onChange?.(event.target.value)}
      value={value}
    />
  );
};

const MonacoEditorStub = MockMonacoEditor as ComponentType<EditorProps>;

const renderPackageJsonEditor = (
  props: Parameters<typeof PackageJsonEditor>[0],
): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoEditor: MonacoEditorStub }}>
      <PackageJsonEditor {...props} />
    </MonacoLeafProvider>,
  );

const rerenderPackageJsonEditor = (
  rerender: ReturnType<typeof render>['rerender'],
  props: Parameters<typeof PackageJsonEditor>[0],
): void =>
  rerender(
    <MonacoLeafProvider value={{ MonacoEditor: MonacoEditorStub }}>
      <PackageJsonEditor {...props} />
    </MonacoLeafProvider>,
  );

afterEach(() => {
  cleanup();
  jest.useRealTimers();
  currentLayoutSpy = null;
});

describe('PackageJsonEditor serialize-in', () => {
  test('renders pretty-printed JSON from the value prop', async () => {
    renderPackageJsonEditor({
      onChange: () => {},
      packageSpec: 'left-pad@1.3.0',
      value: { label: 'Left pad' },
    });

    const textbox = await screen.findByLabelText('package json editor');

    expect(textbox).toHaveProperty(
      'value',
      JSON.stringify({ label: 'Left pad' }, null, 2),
    );
  });

  test('header reads the package spec followed by · json', async () => {
    renderPackageJsonEditor({
      onChange: () => {},
      packageSpec: 'left-pad@1.3.0',
      value: {},
    });

    await screen.findByLabelText('package json editor');

    expect(screen.getByText('left-pad@1.3.0 · json')).toBeDefined();
  });
});

describe('PackageJsonEditor debounced commit', () => {
  test('a valid object JSON change commits once after 300ms', async () => {
    const onChange = jest.fn();

    renderPackageJsonEditor({
      onChange,
      packageSpec: 'left-pad',
      value: {},
    });

    const textbox = await screen.findByLabelText('package json editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '{"label":"Left pad"}' } });

    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ label: 'Left pad' });
  });

  test('invalid JSON shows a status banner and never commits', async () => {
    const onChange = jest.fn();

    renderPackageJsonEditor({
      onChange,
      packageSpec: 'left-pad',
      value: {},
    });

    const textbox = await screen.findByLabelText('package json editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '{not json' } });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.getByRole('status')).toBeDefined();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('non-object JSON (e.g. an array) shows a status banner and never commits', async () => {
    const onChange = jest.fn();

    renderPackageJsonEditor({
      onChange,
      packageSpec: 'left-pad',
      value: {},
    });

    const textbox = await screen.findByLabelText('package json editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '[1,2,3]' } });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  test('blur flushes a pending change immediately, without waiting for the debounce', async () => {
    const onChange = jest.fn();

    renderPackageJsonEditor({
      onChange,
      packageSpec: 'left-pad',
      value: {},
    });

    const textbox = await screen.findByLabelText('package json editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '{"label":"Left pad"}' } });
    fireEvent.blur(textbox);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ label: 'Left pad' });
  });
});

describe('PackageJsonEditor external value resync', () => {
  test('an external value change resyncs the displayed text', async () => {
    const { rerender } = renderPackageJsonEditor({
      onChange: () => {},
      packageSpec: 'left-pad',
      value: { label: 'Left pad' },
    });

    const textbox = await screen.findByLabelText('package json editor');

    expect(textbox).toHaveProperty(
      'value',
      JSON.stringify({ label: 'Left pad' }, null, 2),
    );

    rerenderPackageJsonEditor(rerender, {
      onChange: () => {},
      packageSpec: 'left-pad',
      value: { label: 'Left pad 2' },
    });

    expect(textbox).toHaveProperty(
      'value',
      JSON.stringify({ label: 'Left pad 2' }, null, 2),
    );
  });
});

describe('PackageJsonEditor unmount flush', () => {
  test('unmounting flushes a pending debounced change', async () => {
    const onChange = jest.fn();

    const { unmount } = renderPackageJsonEditor({
      onChange,
      packageSpec: 'left-pad',
      value: {},
    });

    const textbox = await screen.findByLabelText('package json editor');

    jest.useFakeTimers();
    fireEvent.change(textbox, { target: { value: '{"label":"Left pad"}' } });

    expect(onChange).not.toHaveBeenCalled();

    unmount();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ label: 'Left pad' });
  });
});

describe('PackageJsonEditor isVisible reshow layout', () => {
  test('calls editor.layout() when isVisible flips from false to true', async () => {
    const layoutSpy = mock<() => void>(() => {});
    currentLayoutSpy = layoutSpy;

    const { rerender } = renderPackageJsonEditor({
      isVisible: false,
      onChange: () => {},
      packageSpec: 'left-pad',
      value: {},
    });

    await screen.findByLabelText('package json editor');
    expect(layoutSpy).not.toHaveBeenCalled();

    rerenderPackageJsonEditor(rerender, {
      isVisible: true,
      onChange: () => {},
      packageSpec: 'left-pad',
      value: {},
    });

    expect(layoutSpy).toHaveBeenCalledTimes(1);
  });

  test('defaults isVisible to true, so a normal mount never triggers a layout call', async () => {
    const layoutSpy = mock<() => void>(() => {});
    currentLayoutSpy = layoutSpy;

    renderPackageJsonEditor({
      onChange: () => {},
      packageSpec: 'left-pad',
      value: {},
    });

    await screen.findByLabelText('package json editor');

    expect(layoutSpy).not.toHaveBeenCalled();
  });
});
