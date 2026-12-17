import { useEffect, useRef, type RefObject } from 'react';

export interface LayoutableEditor {
  layout: () => void;
}

export const useLayoutOnShow = (
  editorRef: RefObject<LayoutableEditor | null>,
  isVisible: boolean,
): void => {
  const wasVisibleRef = useRef(isVisible);

  useEffect(() => {
    const becameVisible = isVisible && !wasVisibleRef.current;
    wasVisibleRef.current = isVisible;

    if (!becameVisible) return;

    editorRef.current?.layout();
  }, [editorRef, isVisible]);
};
