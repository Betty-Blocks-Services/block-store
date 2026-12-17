import { useEffect, useRef, useState } from 'react';

import type { Widget } from '@/shared';

const PREVIEW_DEBOUNCE_MS = 300;

export const useDebouncedDraft = (draft: Widget | null): Widget | null => {
  const [debouncedDraft, setDebouncedDraft] = useState(draft);
  const previousDraftRef = useRef(draft);

  useEffect(() => {
    const previousDraft = previousDraftRef.current;
    previousDraftRef.current = draft;

    if (draft === previousDraft) return;

    if (draft?.name !== previousDraft?.name) {
      setDebouncedDraft(draft);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setDebouncedDraft(draft);
    }, PREVIEW_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [draft]);

  return debouncedDraft;
};
