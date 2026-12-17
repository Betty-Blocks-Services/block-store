import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';

import { Spinner } from '../Spinner';

afterEach(() => {
  cleanup();
});

describe('Spinner accessibility', () => {
  test('exposes a status role with a Loading label', () => {
    render(<Spinner />);

    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();
  });
});

describe('Spinner sizing', () => {
  test('defaults to a 40px height and width', () => {
    render(<Spinner />);

    const spinner = screen.getByRole('status');

    expect(spinner.style.height).toBe('40px');
    expect(spinner.style.width).toBe('40px');
  });

  test('honors a custom size', () => {
    render(<Spinner size={24} />);

    const spinner = screen.getByRole('status');

    expect(spinner.style.height).toBe('24px');
    expect(spinner.style.width).toBe('24px');
  });
});
