import { useEffect, useRef, useState, type RefObject } from 'react';

import { useEditorUiStore } from '@/stores/editorUiStore';
import { matchesFocusRequest } from './focusMatch';

const HIGHLIGHT_DURATION_MS = 1600;

export interface FocusTarget<Element extends HTMLElement> {
  hasBeenFocused: boolean;
  isFocused: boolean;
  ref: RefObject<Element | null>;
}

export const useFocusTarget = <Element extends HTMLElement = HTMLDivElement>(
  fieldKey: string,
  subKey?: string,
  occurrenceIndex?: number,
): FocusTarget<Element> => {
  const ref = useRef<Element>(null);
  const focusRequest = useEditorUiStore((state) => state.focusRequest);
  const clearFocusRequest = useEditorUiStore(
    (state) => state.clearFocusRequest,
  );

  const [isFocused, setIsFocused] = useState(false);
  const [hasBeenFocused, setHasBeenFocused] = useState(false);
  const [highlightToken, setHighlightToken] = useState(0);

  useEffect(() => {
    if (
      matchesFocusRequest(focusRequest, { fieldKey, occurrenceIndex, subKey })
    ) {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      clearFocusRequest();
      setHighlightToken((token) => token + 1);
    }
  }, [clearFocusRequest, fieldKey, focusRequest, occurrenceIndex, subKey]);

  useEffect(() => {
    if (highlightToken === 0) return undefined;

    setIsFocused(true);
    setHasBeenFocused(true);

    const timeoutId = window.setTimeout(
      () => setIsFocused(false),
      HIGHLIGHT_DURATION_MS,
    );

    return () => window.clearTimeout(timeoutId);
  }, [highlightToken]);

  return { hasBeenFocused, isFocused, ref };
};
