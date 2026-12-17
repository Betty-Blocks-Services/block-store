import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { Tabs } from '../Tabs';

afterEach(() => {
  cleanup();
});

describe('Tabs structure', () => {
  test('renders a tablist with a tab per item', () => {
    render(
      <Tabs
        activeId="code"
        items={[
          { id: 'code', label: 'Code' },
          { id: 'preview', label: 'Preview' },
        ]}
        onSelect={() => {}}
      />,
    );

    expect(screen.getByRole('tablist')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    expect(screen.getByRole('tab', { name: 'Code' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Preview' })).toBeTruthy();
  });
});

describe('Tabs active state', () => {
  test('marks the active tab aria-selected and applies border-accent', () => {
    render(
      <Tabs
        activeId="preview"
        items={[
          { id: 'code', label: 'Code' },
          { id: 'preview', label: 'Preview' },
        ]}
        onSelect={() => {}}
      />,
    );

    const activeTab = screen.getByRole('tab', { name: 'Preview' });
    const inactiveTab = screen.getByRole('tab', { name: 'Code' });

    expect(activeTab.getAttribute('aria-selected')).toBe('true');
    expect(activeTab.className).toContain('border-accent');
    expect(inactiveTab.getAttribute('aria-selected')).toBe('false');
    expect(inactiveTab.className).not.toContain('border-accent');
  });
});

describe('Tabs onSelect contract', () => {
  test('fires onSelect with the clicked item id', () => {
    const handleSelect = mock<(id: string) => void>(() => {});

    render(
      <Tabs
        activeId="code"
        items={[
          { id: 'code', label: 'Code' },
          { id: 'preview', label: 'Preview' },
        ]}
        onSelect={handleSelect}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));

    expect(handleSelect).toHaveBeenCalledWith('preview');
  });
});

describe('Tabs severity indicator', () => {
  test('renders a StatusDot for an item with severity', () => {
    render(
      <Tabs
        activeId="code"
        items={[{ id: 'code', label: 'Code', severity: 'changed' }]}
        onSelect={() => {}}
      />,
    );

    expect(screen.getByRole('img', { name: 'Unsaved changes' })).toBeTruthy();
  });

  test('renders the error StatusDot label for error severity', () => {
    render(
      <Tabs
        activeId="code"
        items={[{ id: 'code', label: 'Code', severity: 'error' }]}
        onSelect={() => {}}
      />,
    );

    expect(screen.getByRole('img', { name: 'Has errors' })).toBeTruthy();
  });

  test('renders the warning StatusDot label for warning severity', () => {
    render(
      <Tabs
        activeId="code"
        items={[{ id: 'code', label: 'Code', severity: 'warning' }]}
        onSelect={() => {}}
      />,
    );

    expect(screen.getByRole('img', { name: 'Has warnings' })).toBeTruthy();
  });

  test('renders no StatusDot for an item without severity', () => {
    render(
      <Tabs
        activeId="code"
        items={[{ id: 'code', label: 'Code' }]}
        onSelect={() => {}}
      />,
    );

    expect(screen.queryByRole('img')).toBeNull();
  });
});
