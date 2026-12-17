import { useCallback, useEffect, useRef, useState } from 'react';

import { shouldAdoptExternalValue } from './debouncedFieldLogic';
import { registerPendingFieldWrite } from './pendingFieldWrites';

export const FIELD_WRITE_DEBOUNCE_MS = 250;

export interface UseDebouncedFieldValueResult {
  flush: () => void;
  onChange: (next: string) => void;
  value: string;
}

export const useDebouncedFieldValue = (
  externalValue: string,
  write: (value: string) => void,
  delay: number = FIELD_WRITE_DEBOUNCE_MS,
): UseDebouncedFieldValueResult => {
  const [localValue, setLocalValue] = useState(externalValue);

  const localValueRef = useRef(externalValue);
  const lastWrittenValueRef = useRef(externalValue);
  const timeoutRef = useRef<number | undefined>(undefined);
  const unregisterRef = useRef<(() => void) | undefined>(undefined);
  const writeRef = useRef(write);

  useEffect(() => {
    writeRef.current = write;
  }, [write]);

  const writeNow = useCallback((): void => {
    window.clearTimeout(timeoutRef.current);
    timeoutRef.current = undefined;
    unregisterRef.current?.();
    unregisterRef.current = undefined;

    const next = localValueRef.current;
    lastWrittenValueRef.current = next;
    writeRef.current(next);
  }, []);

  const cancelPending = useCallback((): void => {
    window.clearTimeout(timeoutRef.current);
    timeoutRef.current = undefined;
    unregisterRef.current?.();
    unregisterRef.current = undefined;

    localValueRef.current = lastWrittenValueRef.current;
    setLocalValue(lastWrittenValueRef.current);
  }, []);

  const flush = useCallback((): void => {
    if (timeoutRef.current === undefined) return;
    writeNow();
  }, [writeNow]);

  const onChange = useCallback(
    (next: string): void => {
      localValueRef.current = next;
      setLocalValue(next);

      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(writeNow, delay);

      if (!unregisterRef.current) {
        unregisterRef.current = registerPendingFieldWrite({
          cancel: cancelPending,
          flush: writeNow,
        });
      }
    },
    [cancelPending, delay, writeNow],
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps -- deliberately runs on every render (no deps array), not just when externalValue changes: a write that lands normalized or rejected leaves externalValue unchanged, so only a per-render check (guarded by hasPendingWrite) can still resync; the adopt branch sets localValueRef to externalValue before scheduling the render, so the next pass finds them equal and settles without looping
  useEffect(() => {
    if (
      !shouldAdoptExternalValue({
        externalValue,
        hasPendingWrite: timeoutRef.current !== undefined,
        localValue: localValueRef.current,
      })
    ) {
      return;
    }

    localValueRef.current = externalValue;
    lastWrittenValueRef.current = externalValue;
    setLocalValue(externalValue);
  });

  useEffect(() => () => flush(), [flush]);

  return { flush, onChange, value: localValue };
};
