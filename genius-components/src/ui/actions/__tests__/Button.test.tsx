import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { Button } from '../Button';

afterEach(() => {
  cleanup();
});

describe('Button variants', () => {
  test('renders the primary variant classes', () => {
    render(<Button variant="primary">Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });

    expect(button.className).toContain('bg-accent');
    expect(button.className).toContain('text-accent-contrast');
  });

  test('renders the default variant classes', () => {
    render(<Button>Cancel</Button>);

    const button = screen.getByRole('button', { name: 'Cancel' });

    expect(button.className).toContain('bg-transparent');
    expect(button.className).toContain('border-border');
  });

  test('renders the brand variant classes', () => {
    render(<Button variant="brand">Upgrade</Button>);

    const button = screen.getByRole('button', { name: 'Upgrade' });

    expect(button.className).toContain('bg-brand-bg');
    expect(button.className).toContain('text-brand-text');
  });
});

describe('Button disabled contract', () => {
  test('blocks onClick while disabled', () => {
    const handleClick = mock(() => {});

    render(
      <Button disabled onClick={handleClick}>
        Save
      </Button>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(handleClick).not.toHaveBeenCalled();
  });

  test('fires onClick while enabled', () => {
    const handleClick = mock(() => {});

    render(<Button onClick={handleClick}>Save</Button>);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
