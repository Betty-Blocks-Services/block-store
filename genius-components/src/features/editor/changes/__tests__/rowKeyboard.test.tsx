import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';

import { handleRowKeyDown } from '../rowKeyboard';

afterEach(() => {
  cleanup();
});

const renderRow = (onActivate: () => void): HTMLElement => {
  const { container } = render(
    <div onKeyDown={handleRowKeyDown(onActivate)} role="button" tabIndex={0} />,
  );

  const row = container.firstElementChild;

  if (!(row instanceof HTMLElement)) {
    throw new Error('expected the rendered row element');
  }

  return row;
};

describe('handleRowKeyDown', () => {
  test('activates and cancels the native event on Enter', () => {
    let activated = false;
    const row = renderRow(() => {
      activated = true;
    });

    const notCanceled = fireEvent.keyDown(row, { key: 'Enter' });

    expect(activated).toBe(true);
    expect(notCanceled).toBe(false);
  });

  test('activates and cancels the native event on Space', () => {
    let activated = false;
    const row = renderRow(() => {
      activated = true;
    });

    const notCanceled = fireEvent.keyDown(row, { key: ' ' });

    expect(activated).toBe(true);
    expect(notCanceled).toBe(false);
  });

  test('ignores every other key without canceling the native event', () => {
    let activated = false;
    const row = renderRow(() => {
      activated = true;
    });

    const notCanceled = fireEvent.keyDown(row, { key: 'Tab' });

    expect(activated).toBe(false);
    expect(notCanceled).toBe(true);
  });

  test('returns a fresh handler function per call, independently reusable', () => {
    const first = handleRowKeyDown(() => {});
    const second = handleRowKeyDown(() => {});

    expect(first).not.toBe(second);
  });
});
