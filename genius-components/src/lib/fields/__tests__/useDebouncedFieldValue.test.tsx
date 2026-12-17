import { afterEach, describe, expect, jest, test } from 'bun:test';
import { act, cleanup, renderHook } from '@testing-library/react';

import {
  cancelPendingFieldWrites,
  flushPendingFieldWrites,
} from '../pendingFieldWrites';
import {
  FIELD_WRITE_DEBOUNCE_MS,
  useDebouncedFieldValue,
} from '../useDebouncedFieldValue';

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

interface HookProps {
  externalValue: string;
  write: (value: string) => void;
}

const renderField = (initialProps: HookProps) =>
  renderHook<ReturnType<typeof useDebouncedFieldValue>, HookProps>(
    ({ externalValue, write }) => useDebouncedFieldValue(externalValue, write),
    {
      initialProps,
    },
  );

describe('useDebouncedFieldValue: initial value', () => {
  test('returns the external value immediately on mount', () => {
    const { result } = renderField({
      externalValue: 'Button',
      write: () => {},
    });

    expect(result.current.value).toBe('Button');
  });
});

describe('useDebouncedFieldValue: onChange debounce', () => {
  test('onChange updates the returned value locally without writing synchronously', () => {
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });

    expect(result.current.value).toBe('AB');
    expect(writes).toEqual([]);
  });

  test('writes the latest value after the debounce delay elapses', () => {
    jest.useFakeTimers();
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    expect(writes).toEqual(['AB']);
  });

  test('rapid successive keystrokes collapse into a single trailing write', () => {
    jest.useFakeTimers();
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS - 50);
    });
    act(() => {
      result.current.onChange('ABC');
    });
    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    expect(writes).toEqual(['ABC']);
  });
});

describe('useDebouncedFieldValue: flush', () => {
  test('flush writes the latest local value immediately, clearing the timer', () => {
    jest.useFakeTimers();
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      result.current.flush();
    });

    expect(writes).toEqual(['AB']);

    jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    expect(writes).toEqual(['AB']);
  });

  test('flush is a no-op when nothing is pending', () => {
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.flush();
    });

    expect(writes).toEqual([]);
  });
});

describe('useDebouncedFieldValue: external value resync', () => {
  test('adopts an external value that differs from the last written value (revert/discard)', () => {
    jest.useFakeTimers();
    const { rerender, result } = renderField({
      externalValue: 'A',
      write: () => {},
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    act(() => {
      rerender({ externalValue: 'Reverted', write: () => {} });
    });

    expect(result.current.value).toBe('Reverted');
  });

  test('does not clobber an in-flight, uncommitted keystroke when externalValue has not changed', () => {
    const { rerender, result } = renderField({
      externalValue: 'A',
      write: () => {},
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      rerender({ externalValue: 'A', write: () => {} });
    });

    expect(result.current.value).toBe('AB');
  });

  test('an external value change while a write is pending does not clobber the in-flight edit (never adopt while pending)', () => {
    jest.useFakeTimers();
    const writes: string[] = [];
    const { rerender, result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      rerender({
        externalValue: 'External',
        write: (value) => writes.push(value),
      });
    });

    expect(result.current.value).toBe('AB');

    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    expect(writes).toEqual(['AB']);
  });
});

describe('useDebouncedFieldValue: normalize/reject resync', () => {
  test('snaps back to the unchanged external value after a write that normalizes away the typed value, without writing a second time', () => {
    jest.useFakeTimers();
    const writes: string[] = [];
    const { rerender, result } = renderField({
      externalValue: 'string',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('');
    });
    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    expect(writes).toEqual(['']);
    expect(result.current.value).toBe('');

    act(() => {
      rerender({
        externalValue: 'string',
        write: (value) => writes.push(value),
      });
    });

    expect(result.current.value).toBe('string');
    expect(writes).toEqual(['']);
  });

  test('snaps back to the unchanged external value after a flushed write is rejected outright (e.g. an invalid keystroke)', () => {
    const writes: string[] = [];
    const { rerender, result } = renderField({
      externalValue: '12',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('12.');
    });
    act(() => {
      result.current.flush();
    });

    expect(writes).toEqual(['12.']);

    act(() => {
      rerender({ externalValue: '12', write: (value) => writes.push(value) });
    });

    expect(result.current.value).toBe('12');
    expect(writes).toEqual(['12.']);
  });
});

describe('useDebouncedFieldValue: pendingFieldWrites registration', () => {
  test('a pending write is flushed by flushPendingFieldWrites (e.g. Cmd+S with no blur)', () => {
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      flushPendingFieldWrites();
    });

    expect(writes).toEqual(['AB']);
  });

  test('cancelPendingFieldWrites drops the pending value without writing and resets the field', () => {
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      cancelPendingFieldWrites();
    });

    expect(writes).toEqual([]);
    expect(result.current.value).toBe('A');
  });

  test('after a cancel, a later flush is a no-op (nothing left pending)', () => {
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      cancelPendingFieldWrites();
    });
    act(() => {
      result.current.flush();
    });

    expect(writes).toEqual([]);
  });

  test('flushing after a normal write does not write twice', () => {
    jest.useFakeTimers();
    const writes: string[] = [];
    const { result } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });
    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });
    act(() => {
      flushPendingFieldWrites();
    });

    expect(writes).toEqual(['AB']);
  });
});

describe('useDebouncedFieldValue: unmount', () => {
  test('unmounting flushes a pending write', () => {
    const writes: string[] = [];
    const { result, unmount } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    act(() => {
      result.current.onChange('AB');
    });

    unmount();

    expect(writes).toEqual(['AB']);
  });

  test('unmounting with nothing pending does not write', () => {
    const writes: string[] = [];
    const { unmount } = renderField({
      externalValue: 'A',
      write: (value) => writes.push(value),
    });

    unmount();

    expect(writes).toEqual([]);
  });
});
