import { useEffect, type ComponentType, type ReactElement } from 'react';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { DiffEditorProps } from '@monaco-editor/react';

import { MonacoLeafProvider } from '@/lib/monaco';
import { CodeDiffPane, type CodeDiffPaneProps } from '../CodeDiffPane';

interface FakeDiffModel {
  modified: { dispose: () => void };
  original: { dispose: () => void };
}

interface FakeDiffEditorInstance {
  getModel: () => FakeDiffModel;
  getModifiedEditor: () => { revealLineInCenter: (line: number) => void };
  layout: () => void;
  setModel: (model: null) => void;
}

interface MonacoDiffEditorStubProps {
  language?: string;
  modified?: string;
  onMount?: (editorInstance: FakeDiffEditorInstance) => void;
  options?: { renderSideBySide?: boolean };
  original?: string;
  theme?: string;
}

let latestProps: MonacoDiffEditorStubProps | null = null;
let currentFakeEditorInstance: FakeDiffEditorInstance | null = null;

const MockMonacoDiffEditor = (
  props: MonacoDiffEditorStubProps,
): ReactElement => {
  latestProps = props;

  useEffect(() => {
    if (currentFakeEditorInstance === null) return;
    props.onMount?.(currentFakeEditorInstance);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      data-language={props.language}
      data-modified={props.modified}
      data-original={props.original}
      data-render-side-by-side={String(
        props.options?.renderSideBySide ?? false,
      )}
      data-testid="diff-editor-stub"
      data-theme={props.theme ?? ''}
    />
  );
};

const MonacoDiffEditorStub =
  MockMonacoDiffEditor as ComponentType<DiffEditorProps>;

const renderCodeDiffPane = (
  props: CodeDiffPaneProps,
): ReturnType<typeof render> =>
  render(
    <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
      <CodeDiffPane {...props} />
    </MonacoLeafProvider>,
  );

afterEach(() => {
  cleanup();
  latestProps = null;
  currentFakeEditorInstance = null;
});

describe('CodeDiffPane header', () => {
  test('renders added/removed line counts from computeLineDelta', () => {
    renderCodeDiffPane({
      language: 'json',
      modified: 'a\nb\nc\nd\ne',
      original: 'a\nb\nc',
      title: 'JSS',
    });

    expect(screen.getByText('+2')).toBeDefined();
    expect(screen.getByText('−0')).toBeDefined();
  });

  test('showHeader={false} renders neither the header nor the layout controls', () => {
    renderCodeDiffPane({
      language: 'json',
      modified: 'b',
      original: 'a',
      showHeader: false,
      title: 'JSS',
    });

    expect(screen.queryByText('diff vs last save')).toBeNull();
    expect(screen.queryByText('JSS')).toBeNull();
    expect(screen.queryByRole('tab', { name: 'Unified' })).toBeNull();
  });
});

describe('CodeDiffPane layout toggle', () => {
  test('uncontrolled: clicking Side by side flips renderSideBySide on the stub', () => {
    renderCodeDiffPane({
      language: 'json',
      modified: 'b',
      original: 'a',
      title: 'JSS',
    });

    expect(
      screen
        .getByTestId('diff-editor-stub')
        .getAttribute('data-render-side-by-side'),
    ).toBe('false');

    fireEvent.click(screen.getByRole('tab', { name: 'Side by side' }));

    expect(
      screen
        .getByTestId('diff-editor-stub')
        .getAttribute('data-render-side-by-side'),
    ).toBe('true');
  });

  test('controlled: clicking Side by side calls onLayoutChange but leaves internal state untouched', () => {
    const onLayoutChange = mock<(layout: 'split' | 'unified') => void>(
      () => {},
    );

    renderCodeDiffPane({
      language: 'json',
      layout: 'unified',
      modified: 'b',
      onLayoutChange,
      original: 'a',
      title: 'JSS',
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Side by side' }));

    expect(onLayoutChange).toHaveBeenCalledWith('split');
    expect(
      screen
        .getByTestId('diff-editor-stub')
        .getAttribute('data-render-side-by-side'),
    ).toBe('false');
    expect(
      screen
        .getByRole('tab', { name: 'Unified' })
        .getAttribute('aria-selected'),
    ).toBe('true');
  });
});

describe('CodeDiffPane isVisible forwarding', () => {
  test('forwards isVisible to the underlying DiffEditor, which lays out on reshow', () => {
    const layoutSpy = mock<() => void>(() => {});
    currentFakeEditorInstance = {
      getModel: () => ({
        modified: { dispose: () => {} },
        original: { dispose: () => {} },
      }),
      getModifiedEditor: () => ({ revealLineInCenter: () => {} }),
      layout: layoutSpy,
      setModel: () => {},
    };

    const { rerender } = render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <CodeDiffPane
          isVisible={false}
          language="json"
          modified="b"
          original="a"
          title="JSS"
        />
      </MonacoLeafProvider>,
    );

    expect(layoutSpy).not.toHaveBeenCalled();

    act(() => {
      rerender(
        <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
          <CodeDiffPane
            isVisible
            language="json"
            modified="b"
            original="a"
            title="JSS"
          />
        </MonacoLeafProvider>,
      );
    });

    expect(layoutSpy).toHaveBeenCalledTimes(1);
  });
});

describe('CodeDiffPane prop forwarding', () => {
  test('forwards bordered, revealLine, language and theme to the stub, and reveals the given line', () => {
    const revealSpy = mock<(line: number) => void>(() => {});
    currentFakeEditorInstance = {
      getModel: () => ({
        modified: { dispose: () => {} },
        original: { dispose: () => {} },
      }),
      getModifiedEditor: () => ({ revealLineInCenter: revealSpy }),
      layout: () => {},
      setModel: () => {},
    };

    const { container } = renderCodeDiffPane({
      bordered: false,
      language: 'typescript',
      modified: 'b',
      original: 'a',
      revealLine: 5,
      theme: 'vs-dark',
      title: 'JSX',
    });

    expect(container.firstElementChild?.className).not.toContain('border');

    const stub = screen.getByTestId('diff-editor-stub');
    expect(stub.getAttribute('data-language')).toBe('typescript');
    expect(stub.getAttribute('data-theme')).toBe('vs-dark');
    expect(stub.getAttribute('data-original')).toBe('a');
    expect(stub.getAttribute('data-modified')).toBe('b');
    expect(latestProps?.language).toBe('typescript');
    expect(revealSpy).toHaveBeenCalledWith(5);
  });
});
