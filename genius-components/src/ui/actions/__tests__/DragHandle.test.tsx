import { createRef } from 'react';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { DragHandle } from '../DragHandle';

afterEach(() => {
  cleanup();
});

describe('DragHandle', () => {
  test('renders a button with the given aria-label', () => {
    render(<DragHandle aria-label="Drag item" />);

    expect(screen.getByRole('button', { name: 'Drag item' })).toBeDefined();
  });

  test('forwards ref to the underlying button', () => {
    const ref = createRef<HTMLButtonElement>();

    render(<DragHandle aria-label="Drag item" ref={ref} />);

    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  test('spreads arbitrary props onto the button', () => {
    const handlePointerDown = mock(() => {});

    render(
      <DragHandle
        aria-label="Drag item"
        data-testid="handle"
        onPointerDown={handlePointerDown}
      />,
    );

    const button = screen.getByTestId('handle');
    fireEvent.pointerDown(button);

    expect(handlePointerDown).toHaveBeenCalledTimes(1);
  });

  test('has a focus-visible affordance', () => {
    render(<DragHandle aria-label="Drag item" />);

    const button = screen.getByRole('button', { name: 'Drag item' });

    expect(button.className).toContain('focus-visible:outline-accent');
  });

  test('placeholder renders an inert, non-interactive, aria-hidden spacer', () => {
    const { container } = render(<DragHandle aria-label="" placeholder />);

    expect(screen.queryByRole('button')).toBeNull();

    const spacer = container.querySelector('span');
    expect(spacer).not.toBeNull();
    expect(spacer?.getAttribute('aria-hidden')).toBe('true');
    expect(spacer?.getAttribute('tabindex')).toBeNull();
    expect(spacer?.onclick).toBeNull();
  });
});
