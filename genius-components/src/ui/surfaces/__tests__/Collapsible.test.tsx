import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';

import { Collapsible } from '../Collapsible';

afterEach(() => {
  cleanup();
});

describe('Collapsible structure', () => {
  test('renders the title in a summary and children in the body', () => {
    const { container } = render(
      <Collapsible title="Advanced options">
        <p>Body content</p>
      </Collapsible>,
    );

    const summary = container.querySelector('summary');

    expect(summary?.textContent).toContain('Advanced options');
    expect(screen.getByText('Body content')).toBeTruthy();
  });

  test('defaults to closed', () => {
    const { container } = render(
      <Collapsible title="Advanced options">
        <p>Body content</p>
      </Collapsible>,
    );

    const details = container.querySelector('details');

    expect(details?.open).toBe(false);
  });

  test('opens when defaultOpen is true', () => {
    const { container } = render(
      <Collapsible defaultOpen title="Advanced options">
        <p>Body content</p>
      </Collapsible>,
    );

    const details = container.querySelector('details');

    expect(details?.open).toBe(true);
  });

  test('renders the chevron icon', () => {
    const { container } = render(
      <Collapsible title="Advanced options">
        <p>Body content</p>
      </Collapsible>,
    );

    expect(container.querySelector('svg')).toBeTruthy();
  });
});
