import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { Tooltip } from '../Tooltip';

afterEach(() => {
  cleanup();
});

describe('Tooltip wiring', () => {
  test('wires the trigger to the bubble via aria-describedby', () => {
    render(
      <Tooltip title="Delete widget">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'Delete' });
    const bubble = screen.getByRole('tooltip');

    const describedBy = trigger.getAttribute('aria-describedby');

    if (!describedBy) {
      throw new Error('expected aria-describedby to be set');
    }

    expect(bubble.id).toBe(describedBy);
    expect(bubble.textContent).toBe('Delete widget');
  });

  test('renders the bubble hidden at rest via the opacity-0 class', () => {
    render(
      <Tooltip title="Delete widget">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    expect(screen.getByRole('tooltip').className).toContain('opacity-0');
  });

  test('exposes the CSS hover/focus-within reveal classes the browser uses to show the bubble', () => {
    render(
      <Tooltip title="Delete widget">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    const bubble = screen.getByRole('tooltip');

    expect(bubble.className).toContain('group-hover:opacity-100');
    expect(bubble.className).toContain('group-focus-within:opacity-100');
  });

  test('focusing the trigger keeps it wired to the bubble (reveal is pure CSS :focus-within, not asserted here)', () => {
    render(
      <Tooltip title="Delete widget">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'Delete' });
    trigger.focus();
    fireEvent.focus(trigger);

    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-describedby')).toBe(
      screen.getByRole('tooltip').id,
    );
  });

  test('wraps long titles with a max-w-xs class', () => {
    render(
      <Tooltip title="A very long tooltip description that should wrap">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    expect(screen.getByRole('tooltip').className).toContain('max-w-xs');
  });
});

describe('Tooltip placement class buckets', () => {
  test('applies the top-start placement classes', () => {
    render(
      <Tooltip placement="top-start" title="Delete widget">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    const bubbleClassName = screen.getByRole('tooltip').className;

    expect(bubbleClassName).toContain('bottom-full');
    expect(bubbleClassName).toContain('mb-2');
    expect(bubbleClassName).toContain('left-0');
  });

  test('applies the bottom-end placement classes', () => {
    render(
      <Tooltip placement="bottom-end" title="Delete widget">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    const bubbleClassName = screen.getByRole('tooltip').className;

    expect(bubbleClassName).toContain('top-full');
    expect(bubbleClassName).toContain('mt-2');
    expect(bubbleClassName).toContain('right-0');
  });

  test('defaults to the top-center placement classes', () => {
    render(
      <Tooltip title="Delete widget">
        <button type="button">Delete</button>
      </Tooltip>,
    );

    const bubbleClassName = screen.getByRole('tooltip').className;

    expect(bubbleClassName).toContain('bottom-full');
    expect(bubbleClassName).toContain('left-1/2');
    expect(bubbleClassName).toContain('-translate-x-1/2');
  });
});
