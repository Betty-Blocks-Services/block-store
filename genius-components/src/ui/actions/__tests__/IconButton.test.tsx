import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { IconButton } from '../IconButton';

afterEach(() => {
  cleanup();
});

describe('IconButton variants', () => {
  test('renders the ghost variant classes by default', () => {
    render(<IconButton aria-label="Delete" />);

    expect(screen.getByRole('button', { name: 'Delete' }).className).toContain(
      'border-0',
    );
  });

  test('renders the outline variant classes', () => {
    render(<IconButton aria-label="Delete" variant="outline" />);

    const button = screen.getByRole('button', { name: 'Delete' });

    expect(button.className).toContain('rounded-full');
    expect(button.className).toContain('border-border');
  });

  test('renders the chrome tone classes', () => {
    render(<IconButton aria-label="Delete" tone="chrome" />);

    expect(screen.getByRole('button', { name: 'Delete' }).className).toContain(
      'text-on-chrome-secondary',
    );
  });

  test('renders the default tone classes', () => {
    expect(
      render(<IconButton aria-label="Delete" />).container.querySelector(
        'button',
      )?.className,
    ).toContain('text-text-secondary');
  });
});

describe('IconButton disabled contract', () => {
  test('blocks onClick while disabled', () => {
    const handleClick = mock(() => {});

    render(<IconButton aria-label="Delete" disabled onClick={handleClick} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(handleClick).not.toHaveBeenCalled();
  });
});

describe('IconButton accessible name contract (type-level)', () => {
  test('requires an aria-label prop to compile', () => {
    const element = (
      // @ts-expect-error -- aria-label is a required prop on IconButtonProps
      <IconButton onClick={() => {}} />
    );

    expect(element).toBeTruthy();
  });
});
