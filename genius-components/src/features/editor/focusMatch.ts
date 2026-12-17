import type { FocusRequest } from '@/stores/editorUiStore';

export interface FocusMatchTarget {
  fieldKey: string;
  occurrenceIndex?: number;
  subKey?: string;
}

export const matchesFocusRequest = (
  focusRequest: FocusRequest | null,
  target: FocusMatchTarget,
): boolean => {
  if (focusRequest === null) return false;
  if (focusRequest.fieldKey !== target.fieldKey) return false;
  if (focusRequest.subKey !== target.subKey) return false;

  return (
    focusRequest.occurrenceIndex === undefined ||
    target.occurrenceIndex === undefined ||
    focusRequest.occurrenceIndex === target.occurrenceIndex
  );
};
