import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { Card } from '../Card';

afterEach(() => {
  cleanup();
});

describe('Card rest spread', () => {
  test('forwards onClick, data attributes, and children', () => {
    const handleClick = mock(() => {});

    render(
      <Card data-testid="widget-card" onClick={handleClick}>
        Card content
      </Card>,
    );

    const card = screen.getByTestId('widget-card');
    expect(screen.getByText('Card content')).toBeTruthy();

    fireEvent.click(card);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});

describe('Card padding map', () => {
  test('applies p-4 for compact padding', () => {
    render(<Card data-testid="widget-card" padding="compact" />);

    expect(screen.getByTestId('widget-card').className).toContain('p-4');
  });

  test('applies p-6 for default padding', () => {
    render(<Card data-testid="widget-card" />);

    expect(screen.getByTestId('widget-card').className).toContain('p-6');
  });

  test('applies no padding utility for none', () => {
    render(<Card data-testid="widget-card" padding="none" />);

    const { className } = screen.getByTestId('widget-card');

    expect(className).not.toContain('p-4');
    expect(className).not.toContain('p-6');
  });
});

describe('Card className merging', () => {
  test('appends a custom className to the base classes', () => {
    render(<Card className="custom-card" data-testid="widget-card" />);

    const { className } = screen.getByTestId('widget-card');

    expect(className).toContain('rounded-md');
    expect(className).toContain('custom-card');
  });
});
