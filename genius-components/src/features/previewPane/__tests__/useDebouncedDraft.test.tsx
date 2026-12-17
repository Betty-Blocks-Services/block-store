import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { act, cleanup, renderHook } from '@testing-library/react';

import type { Widget } from '@/shared';
import { useDebouncedDraft } from '../useDebouncedDraft';

const makeWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div></div>',
  metadata: '{}',
  name: 'Test',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

const PREVIEW_DEBOUNCE_MS = 300;

interface DraftProps {
  draft: Widget | null;
}

const renderDraftHook = (initialProps: DraftProps) =>
  renderHook<Widget | null, DraftProps>(
    ({ draft }) => useDebouncedDraft(draft),
    { initialProps },
  );

interface FakeTimer {
  callback: () => void;
  delay: number;
}

let timers: Map<number, FakeTimer>;
let nextTimerId: number;
let originalSetTimeout: typeof window.setTimeout;
let originalClearTimeout: typeof window.clearTimeout;

const flushTimers = (): void => {
  const pending = [...timers.values()];
  timers.clear();
  act(() => {
    pending.forEach((timer) => timer.callback());
  });
};

beforeEach(() => {
  timers = new Map();
  nextTimerId = 1;
  originalSetTimeout = window.setTimeout;
  originalClearTimeout = window.clearTimeout;

  window.setTimeout = ((callback: () => void, delay?: number) => {
    const id = nextTimerId++;
    timers.set(id, { callback, delay: delay ?? 0 });
    return id as unknown as ReturnType<typeof window.setTimeout>;
  }) as typeof window.setTimeout;

  window.clearTimeout = ((id?: Parameters<typeof window.clearTimeout>[0]) => {
    if (typeof id === 'number') timers.delete(id);
  }) as typeof window.clearTimeout;
});

afterEach(() => {
  window.setTimeout = originalSetTimeout;
  window.clearTimeout = originalClearTimeout;
  cleanup();
});

describe('useDebouncedDraft: initial value', () => {
  test('returns the initial draft immediately, without scheduling a timer', () => {
    const draft = makeWidget({ displayName: 'Button' });
    const { result } = renderHook(() => useDebouncedDraft(draft));

    expect(result.current).toBe(draft);
    expect(timers.size).toBe(0);
  });

  test('returns null immediately when the initial draft is null', () => {
    const { result } = renderHook(() => useDebouncedDraft(null));

    expect(result.current).toBeNull();
  });
});

describe('useDebouncedDraft: trailing debounce on edits', () => {
  test('an edit to the same widget schedules a 300ms trailing update instead of applying immediately', () => {
    const draftA = makeWidget({ displayName: 'Button' });
    const draftB = makeWidget({ displayName: 'Button (edited)' });
    const { rerender, result } = renderDraftHook({ draft: draftA });

    act(() => {
      rerender({ draft: draftB });
    });

    expect(result.current).toBe(draftA);
    expect(timers.size).toBe(1);
    expect([...timers.values()][0].delay).toBe(PREVIEW_DEBOUNCE_MS);

    flushTimers();

    expect(result.current).toBe(draftB);
  });

  test('rapid successive edits collapse into a single pending timer for only the latest value', () => {
    const draftA = makeWidget({ displayName: 'A' });
    const draftB = makeWidget({ displayName: 'B' });
    const draftC = makeWidget({ displayName: 'C' });
    const { rerender, result } = renderDraftHook({ draft: draftA });

    act(() => {
      rerender({ draft: draftB });
    });
    act(() => {
      rerender({ draft: draftC });
    });

    expect(timers.size).toBe(1);

    flushTimers();

    expect(result.current).toBe(draftC);
  });
});

describe('useDebouncedDraft: widget-name change flushes immediately', () => {
  test('switching to a widget with a different name bypasses the debounce entirely', () => {
    const draftA = makeWidget({ displayName: 'Button', name: 'button' });
    const draftB = makeWidget({ displayName: 'Card', name: 'card' });
    const { rerender, result } = renderDraftHook({ draft: draftA });

    act(() => {
      rerender({ draft: draftB });
    });

    expect(result.current).toBe(draftB);
    expect(timers.size).toBe(0);
  });

  test('switching from null to a widget applies immediately', () => {
    const draft = makeWidget({ displayName: 'Button' });
    const { rerender, result } = renderDraftHook({ draft: null });

    act(() => {
      rerender({ draft });
    });

    expect(result.current).toBe(draft);
    expect(timers.size).toBe(0);
  });
});

describe('useDebouncedDraft: cleanup', () => {
  test('unmounting clears a pending debounce timer', () => {
    const draftA = makeWidget({ displayName: 'Button' });
    const draftB = makeWidget({ displayName: 'Button (edited)' });
    const { rerender, unmount } = renderDraftHook({ draft: draftA });

    act(() => {
      rerender({ draft: draftB });
    });

    expect(timers.size).toBe(1);

    unmount();

    expect(timers.size).toBe(0);
  });

  test('re-rendering with the same edit again after the previous one clears the earlier pending timer', () => {
    const draftA = makeWidget({ displayName: 'Button' });
    const draftB = makeWidget({ displayName: 'Button (edited once)' });
    const draftC = makeWidget({ displayName: 'Button (edited twice)' });
    const { rerender } = renderDraftHook({ draft: draftA });

    act(() => {
      rerender({ draft: draftB });
    });

    const firstTimerId = [...timers.keys()][0];

    act(() => {
      rerender({ draft: draftC });
    });

    expect(timers.has(firstTimerId)).toBe(false);
    expect(timers.size).toBe(1);
  });
});
