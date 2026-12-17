import { afterEach, describe, expect, mock, test, type Mock } from 'bun:test';
import { act, cleanup, render, screen } from '@testing-library/react';
import { useEffect, type ComponentType, type ReactElement } from 'react';
import type { DiffEditorProps } from '@monaco-editor/react';

import { DiffEditor } from '../DiffEditor';
import { buildDiffEditorOptions } from '../diffEditorOptions';
import { MonacoLeafProvider } from '../MonacoLeafContext';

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
  onMount?: (editorInstance: FakeDiffEditorInstance) => void;
  options: ReturnType<typeof buildDiffEditorOptions>;
}

let currentFakeEditorInstance: FakeDiffEditorInstance | null = null;

const MockMonacoDiffEditor = ({
  onMount,
  options,
}: MonacoDiffEditorStubProps): ReactElement => {
  useEffect(() => {
    if (currentFakeEditorInstance === null) return;
    onMount?.(currentFakeEditorInstance);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div data-options={JSON.stringify(options)} data-testid="monaco-diff" />
  );
};

const MonacoDiffEditorStub =
  MockMonacoDiffEditor as ComponentType<DiffEditorProps>;

interface FakeEditorHarness {
  disposeModSpy: Mock<() => void>;
  disposeOrigSpy: Mock<() => void>;
  instance: FakeDiffEditorInstance;
  layoutSpy: Mock<() => void>;
  revealSpy: Mock<(line: number) => void>;
  setModelSpy: Mock<(model: null) => void>;
}

const createFakeEditorInstance = (): FakeEditorHarness => {
  const revealSpy = mock<(line: number) => void>(() => {});
  const setModelSpy = mock<(model: null) => void>(() => {});
  const disposeOrigSpy = mock<() => void>(() => {});
  const disposeModSpy = mock<() => void>(() => {});
  const layoutSpy = mock<() => void>(() => {});

  const instance: FakeDiffEditorInstance = {
    getModel: () => ({
      modified: { dispose: disposeModSpy },
      original: { dispose: disposeOrigSpy },
    }),
    getModifiedEditor: () => ({ revealLineInCenter: revealSpy }),
    layout: layoutSpy,
    setModel: setModelSpy,
  };

  return {
    disposeModSpy,
    disposeOrigSpy,
    instance,
    layoutSpy,
    revealSpy,
    setModelSpy,
  };
};

afterEach(() => {
  cleanup();
  currentFakeEditorInstance = null;
});

describe('DiffEditor mount reveal', () => {
  test('reveals the given line via the modified editor on mount', async () => {
    const { instance, revealSpy } = createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor language="json" modified="b" original="a" revealLine={7} />
      </MonacoLeafProvider>,
    );

    await screen.findByTestId('monaco-diff');

    expect(revealSpy).toHaveBeenCalledWith(7);
  });

  test('does not reveal when revealLine is undefined', async () => {
    const { instance, revealSpy } = createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor language="json" modified="b" original="a" />
      </MonacoLeafProvider>,
    );

    await screen.findByTestId('monaco-diff');

    expect(revealSpy).not.toHaveBeenCalled();
  });
});

describe('DiffEditor revealLine changes', () => {
  test('reveals again when revealLine changes on a subsequent render', async () => {
    const { instance, revealSpy } = createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    const { rerender } = render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor language="json" modified="b" original="a" revealLine={3} />
      </MonacoLeafProvider>,
    );

    await screen.findByTestId('monaco-diff');
    expect(revealSpy).toHaveBeenCalledWith(3);

    revealSpy.mockClear();

    act(() => {
      rerender(
        <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
          <DiffEditor
            language="json"
            modified="b"
            original="a"
            revealLine={9}
          />
        </MonacoLeafProvider>,
      );
    });

    expect(revealSpy).toHaveBeenCalledWith(9);
    expect(revealSpy).toHaveBeenCalledTimes(1);
  });
});

describe('DiffEditor unmount cleanup', () => {
  test('disposes the diff model and detaches it from the editor on unmount', async () => {
    const { disposeModSpy, disposeOrigSpy, instance, setModelSpy } =
      createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    const { unmount } = render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor language="json" modified="b" original="a" />
      </MonacoLeafProvider>,
    );

    await screen.findByTestId('monaco-diff');

    act(() => {
      unmount();
    });

    expect(setModelSpy).toHaveBeenCalledWith(null);
    expect(disposeOrigSpy).toHaveBeenCalledTimes(1);
    expect(disposeModSpy).toHaveBeenCalledTimes(1);
  });
});

describe('DiffEditor isVisible reshow layout', () => {
  test('calls layout() on the diff editor instance when isVisible flips from false to true', async () => {
    const { instance, layoutSpy } = createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    const { rerender } = render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor
          isVisible={false}
          language="json"
          modified="b"
          original="a"
        />
      </MonacoLeafProvider>,
    );

    await screen.findByTestId('monaco-diff');
    expect(layoutSpy).not.toHaveBeenCalled();

    act(() => {
      rerender(
        <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
          <DiffEditor isVisible language="json" modified="b" original="a" />
        </MonacoLeafProvider>,
      );
    });

    expect(layoutSpy).toHaveBeenCalledTimes(1);
  });

  test('defaults isVisible to true, so mounting visible never lays out on its own', async () => {
    const { instance, layoutSpy } = createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor language="json" modified="b" original="a" />
      </MonacoLeafProvider>,
    );

    await screen.findByTestId('monaco-diff');

    expect(layoutSpy).not.toHaveBeenCalled();
  });
});

describe('DiffEditor options', () => {
  test('passes buildDiffEditorOptions(true) through by default', async () => {
    const { instance } = createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor language="json" modified="b" original="a" />
      </MonacoLeafProvider>,
    );

    const stub = await screen.findByTestId('monaco-diff');

    expect(stub.getAttribute('data-options')).toBe(
      JSON.stringify(buildDiffEditorOptions(true)),
    );
  });

  test('passes buildDiffEditorOptions(false) when renderSideBySide is false', async () => {
    const { instance } = createFakeEditorInstance();
    currentFakeEditorInstance = instance;

    render(
      <MonacoLeafProvider value={{ MonacoDiffEditor: MonacoDiffEditorStub }}>
        <DiffEditor
          language="json"
          modified="b"
          original="a"
          renderSideBySide={false}
        />
      </MonacoLeafProvider>,
    );

    const stub = await screen.findByTestId('monaco-diff');

    expect(stub.getAttribute('data-options')).toBe(
      JSON.stringify(buildDiffEditorOptions(false)),
    );
  });
});
