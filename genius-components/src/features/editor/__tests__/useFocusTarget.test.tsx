import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';

import { useEditorUiStore } from '@/stores/editorUiStore';
import { useFocusTarget } from '../useFocusTarget';

interface FakeTimer {
  callback: () => void;
  delay: number;
}

let timers: Map<number, FakeTimer>;
let nextTimerId: number;
let setTimeoutCallCount: number;
let clearTimeoutCallCount: number;
let originalSetTimeout: typeof window.setTimeout;
let originalClearTimeout: typeof window.clearTimeout;

const flushTimers = (): void => {
  const pending = [...timers.values()];
  timers.clear();
  act(() => {
    pending.forEach((timer) => timer.callback());
  });
};

const Probe = ({
  fieldKey,
  occurrenceIndex,
  subKey,
  testId = 'probe',
}: {
  fieldKey: string;
  occurrenceIndex?: number;
  subKey?: string;
  testId?: string;
}): ReactElement => {
  const { hasBeenFocused, isFocused, ref } = useFocusTarget<HTMLDivElement>(
    fieldKey,
    subKey,
    occurrenceIndex,
  );

  return (
    <div
      data-has-been-focused={hasBeenFocused}
      data-is-focused={isFocused}
      data-testid={testId}
      ref={ref}
    />
  );
};

beforeEach(() => {
  useEditorUiStore.setState({
    activeTab: 'metadata',
    codeSubTab: 'jss',
    focusRequest: null,
    previewSourceOverride: null,
    rightPaneView: 'playground',
  });

  timers = new Map();
  nextTimerId = 1;
  setTimeoutCallCount = 0;
  clearTimeoutCallCount = 0;
  originalSetTimeout = window.setTimeout;
  originalClearTimeout = window.clearTimeout;

  window.setTimeout = ((callback: () => void, delay?: number) => {
    setTimeoutCallCount += 1;
    const id = nextTimerId++;
    timers.set(id, { callback, delay: delay ?? 0 });
    return id as unknown as ReturnType<typeof window.setTimeout>;
  }) as typeof window.setTimeout;

  window.clearTimeout = ((id?: Parameters<typeof window.clearTimeout>[0]) => {
    clearTimeoutCallCount += 1;
    if (typeof id === 'number') timers.delete(id);
  }) as typeof window.clearTimeout;
});

afterEach(() => {
  window.setTimeout = originalSetTimeout;
  window.clearTimeout = originalClearTimeout;
  cleanup();
});

describe('useFocusTarget: no matching focus request', () => {
  test('stays unfocused when there is no focus request at all', () => {
    render(<Probe fieldKey="displayName" />);

    const probe = screen.getByTestId('probe');
    expect(probe.getAttribute('data-is-focused')).toBe('false');
    expect(probe.getAttribute('data-has-been-focused')).toBe('false');
    expect(timers.size).toBe(0);
  });

  test('stays unfocused when the focus request targets a different field', () => {
    useEditorUiStore.setState({
      focusRequest: { fieldKey: 'category', tab: 'metadata' },
    });

    render(<Probe fieldKey="displayName" />);

    const probe = screen.getByTestId('probe');
    expect(probe.getAttribute('data-is-focused')).toBe('false');
  });

  test('stays unfocused when the field matches but the subKey does not', () => {
    useEditorUiStore.setState({
      focusRequest: {
        fieldKey: 'pagevariables',
        subKey: 'other',
        tab: 'data',
      },
    });

    render(<Probe fieldKey="pagevariables" subKey="counter" />);

    const probe = screen.getByTestId('probe');
    expect(probe.getAttribute('data-is-focused')).toBe('false');
  });
});

describe('useFocusTarget: occurrence disambiguation', () => {
  test('highlights only the requested occurrence when siblings share a field and sub key', () => {
    const scrollIntoViewMock = mock(() => {});
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    try {
      useEditorUiStore.setState({
        focusRequest: {
          fieldKey: 'params',
          occurrenceIndex: 1,
          subKey: '',
          tab: 'options',
        },
      });

      render(
        <>
          <Probe
            fieldKey="params"
            occurrenceIndex={0}
            subKey=""
            testId="first"
          />
          <Probe
            fieldKey="params"
            occurrenceIndex={1}
            subKey=""
            testId="second"
          />
        </>,
      );

      expect(screen.getByTestId('first').getAttribute('data-is-focused')).toBe(
        'false',
      );
      expect(screen.getByTestId('second').getAttribute('data-is-focused')).toBe(
        'true',
      );
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });
});

describe('useFocusTarget: a matching focus request', () => {
  test('scrolls the ref into view, marks focused, and clears the request', () => {
    const scrollIntoViewMock = mock(() => {});
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    try {
      useEditorUiStore.setState({
        focusRequest: { fieldKey: 'displayName', tab: 'metadata' },
      });

      render(<Probe fieldKey="displayName" />);

      const probe = screen.getByTestId('probe');
      expect(probe.getAttribute('data-is-focused')).toBe('true');
      expect(probe.getAttribute('data-has-been-focused')).toBe('true');
      expect(scrollIntoViewMock).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
      });
      expect(useEditorUiStore.getState().focusRequest).toBeNull();
      expect(setTimeoutCallCount).toBe(1);
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  test('fires the highlight-reset timeout callback when the focus request is not cleared between renders', () => {
    const scrollIntoViewMock = mock(() => {});
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoViewMock;
    const originalClearFocusRequest =
      useEditorUiStore.getState().clearFocusRequest;

    try {
      useEditorUiStore.setState({
        clearFocusRequest: () => {},
        focusRequest: { fieldKey: 'displayName', tab: 'metadata' },
      });

      render(<Probe fieldKey="displayName" />);

      expect(setTimeoutCallCount).toBe(1);
      expect(clearTimeoutCallCount).toBe(0);
      expect(timers.size).toBe(1);

      flushTimers();

      expect(screen.getByTestId('probe').getAttribute('data-is-focused')).toBe(
        'false',
      );
      expect(
        screen.getByTestId('probe').getAttribute('data-has-been-focused'),
      ).toBe('true');
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
      act(() => {
        useEditorUiStore.setState({
          clearFocusRequest: originalClearFocusRequest,
        });
      });
    }
  });

  test('consuming and clearing the request leaves the highlight-reset timer intact so the highlight ends after its duration', () => {
    useEditorUiStore.setState({
      focusRequest: { fieldKey: 'displayName', tab: 'metadata' },
    });

    render(<Probe fieldKey="displayName" />);

    expect(useEditorUiStore.getState().focusRequest).toBeNull();
    expect(screen.getByTestId('probe').getAttribute('data-is-focused')).toBe(
      'true',
    );
    expect(setTimeoutCallCount).toBe(1);
    expect(timers.size).toBe(1);

    flushTimers();

    expect(screen.getByTestId('probe').getAttribute('data-is-focused')).toBe(
      'false',
    );
    expect(
      screen.getByTestId('probe').getAttribute('data-has-been-focused'),
    ).toBe('true');
  });
});

describe('useFocusTarget: request lifecycle across persisted panels', () => {
  test('re-firing the same request re-highlights after the previous highlight ended', () => {
    render(<Probe fieldKey="displayName" />);

    act(() => {
      useEditorUiStore.setState({
        focusRequest: { fieldKey: 'displayName', tab: 'metadata' },
      });
    });

    expect(screen.getByTestId('probe').getAttribute('data-is-focused')).toBe(
      'true',
    );
    expect(useEditorUiStore.getState().focusRequest).toBeNull();

    flushTimers();

    expect(screen.getByTestId('probe').getAttribute('data-is-focused')).toBe(
      'false',
    );

    act(() => {
      useEditorUiStore.setState({
        focusRequest: { fieldKey: 'displayName', tab: 'metadata' },
      });
    });

    expect(screen.getByTestId('probe').getAttribute('data-is-focused')).toBe(
      'true',
    );
  });

  test('after a jump is consumed no field stays highlighted at rest and siblings never light up', () => {
    render(
      <>
        <Probe fieldKey="params" occurrenceIndex={0} subKey="" testId="first" />
        <Probe
          fieldKey="params"
          occurrenceIndex={1}
          subKey=""
          testId="second"
        />
      </>,
    );

    act(() => {
      useEditorUiStore.setState({
        focusRequest: {
          fieldKey: 'params',
          occurrenceIndex: 0,
          subKey: '',
          tab: 'options',
        },
      });
    });

    expect(screen.getByTestId('first').getAttribute('data-is-focused')).toBe(
      'true',
    );
    expect(screen.getByTestId('second').getAttribute('data-is-focused')).toBe(
      'false',
    );
    expect(useEditorUiStore.getState().focusRequest).toBeNull();

    act(() => {
      useEditorUiStore.setState({ activeTab: 'metadata' });
    });
    flushTimers();

    expect(screen.getByTestId('first').getAttribute('data-is-focused')).toBe(
      'false',
    );
    expect(screen.getByTestId('second').getAttribute('data-is-focused')).toBe(
      'false',
    );
  });
});
