import { describe, expect, mock, test } from 'bun:test';
import { renderHook } from '@testing-library/react';
import { useRef, type RefObject } from 'react';

import { useLayoutOnShow, type LayoutableEditor } from '../useLayoutOnShow';

const renderWithEditorRef = (
  initialVisible: boolean,
): {
  rerender: (isVisible: boolean) => void;
  setEditor: (editor: LayoutableEditor | null) => void;
} => {
  let editorRef: RefObject<LayoutableEditor | null> = { current: null };

  const { rerender: rerenderHook } = renderHook(
    ({ isVisible }: { isVisible: boolean }) => {
      const ref = useRef<LayoutableEditor | null>(editorRef.current);
      editorRef = ref;
      useLayoutOnShow(ref, isVisible);
    },
    { initialProps: { isVisible: initialVisible } },
  );

  return {
    rerender: (isVisible: boolean) => rerenderHook({ isVisible }),
    setEditor: (editor) => {
      editorRef.current = editor;
    },
  };
};

describe('useLayoutOnShow', () => {
  test('does not call layout on initial mount, even when visible from the start', () => {
    const layoutSpy = mock<() => void>(() => {});
    const { setEditor } = renderWithEditorRef(true);
    setEditor({ layout: layoutSpy });

    expect(layoutSpy).not.toHaveBeenCalled();
  });

  test('calls layout when isVisible transitions from false to true', () => {
    const layoutSpy = mock<() => void>(() => {});
    const { rerender, setEditor } = renderWithEditorRef(false);
    setEditor({ layout: layoutSpy });

    rerender(true);

    expect(layoutSpy).toHaveBeenCalledTimes(1);
  });

  test('does not call layout when isVisible stays true across rerenders', () => {
    const layoutSpy = mock<() => void>(() => {});
    const { rerender, setEditor } = renderWithEditorRef(true);
    setEditor({ layout: layoutSpy });

    rerender(true);

    expect(layoutSpy).not.toHaveBeenCalled();
  });

  test('does not call layout when isVisible transitions from true to false', () => {
    const layoutSpy = mock<() => void>(() => {});
    const { rerender, setEditor } = renderWithEditorRef(true);
    setEditor({ layout: layoutSpy });

    rerender(false);

    expect(layoutSpy).not.toHaveBeenCalled();
  });

  test('guards a null editor ref on the visible transition without throwing', () => {
    const { rerender } = renderWithEditorRef(false);

    expect(() => rerender(true)).not.toThrow();
  });

  test('re-triggers on a second false-to-true transition', () => {
    const layoutSpy = mock<() => void>(() => {});
    const { rerender, setEditor } = renderWithEditorRef(false);
    setEditor({ layout: layoutSpy });

    rerender(true);
    rerender(false);
    rerender(true);

    expect(layoutSpy).toHaveBeenCalledTimes(2);
  });
});
