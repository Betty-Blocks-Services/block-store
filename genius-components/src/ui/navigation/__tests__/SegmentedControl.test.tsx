import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { SegmentedControl } from '../SegmentedControl';

afterEach(() => {
  cleanup();
});

describe('SegmentedControl structure', () => {
  test('renders a tablist with a tab per option', () => {
    render(
      <SegmentedControl
        onChange={() => {}}
        options={[
          { label: 'Code', value: 'code' },
          { label: 'Preview', value: 'preview' },
        ]}
        value="code"
      />,
    );

    expect(screen.getByRole('tablist')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  test('aria-selected follows the current value', () => {
    render(
      <SegmentedControl
        onChange={() => {}}
        options={[
          { label: 'Code', value: 'code' },
          { label: 'Preview', value: 'preview' },
        ]}
        value="preview"
      />,
    );

    expect(
      screen.getByRole('tab', { name: 'Code' }).getAttribute('aria-selected'),
    ).toBe('false');
    expect(
      screen
        .getByRole('tab', { name: 'Preview' })
        .getAttribute('aria-selected'),
    ).toBe('true');
  });
});

describe('SegmentedControl onChange contract', () => {
  test('fires onChange with the clicked option value', () => {
    const handleChange = mock<(value: string) => void>(() => {});

    render(
      <SegmentedControl
        onChange={handleChange}
        options={[
          { label: 'Code', value: 'code' },
          { label: 'Preview', value: 'preview' },
        ]}
        value="code"
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));

    expect(handleChange).toHaveBeenCalledWith('preview');
  });

  test('does not fire onChange for a disabled option', () => {
    const handleChange = mock<(value: string) => void>(() => {});

    render(
      <SegmentedControl
        onChange={handleChange}
        options={[
          { label: 'Code', value: 'code' },
          { disabled: true, label: 'Preview', value: 'preview' },
        ]}
        value="code"
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));

    expect(handleChange).not.toHaveBeenCalled();
  });

  test('narrows the onChange payload to the generic value type', () => {
    type Mode = 'edit' | 'preview';

    const handleChange = mock<(value: Mode) => void>(() => {});

    render(
      <SegmentedControl<Mode>
        onChange={handleChange}
        options={[
          { label: 'Edit', value: 'edit' },
          { label: 'Preview', value: 'preview' },
        ]}
        value="edit"
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));

    expect(handleChange).toHaveBeenCalledWith('preview');
  });
});

describe('SegmentedControl variants', () => {
  test('applies the bar variant class', () => {
    render(
      <SegmentedControl
        onChange={() => {}}
        options={[{ label: 'Code', value: 'code' }]}
        value="code"
        variant="bar"
      />,
    );

    expect(screen.getByRole('tablist').className).toContain(
      'segmented-control--bar',
    );
  });

  test('defaults to the pill variant', () => {
    render(
      <SegmentedControl
        onChange={() => {}}
        options={[{ label: 'Code', value: 'code' }]}
        value="code"
      />,
    );

    expect(screen.getByRole('tablist').className).not.toContain(
      'segmented-control--bar',
    );
  });
});

describe('SegmentedControl slot support', () => {
  test('accepts ReactNode labels and a title attribute', () => {
    render(
      <SegmentedControl
        onChange={() => {}}
        options={[
          {
            label: <span>Code label</span>,
            title: 'Switch to code',
            value: 'code',
          },
        ]}
        value="code"
      />,
    );

    const tab = screen.getByRole('tab', { name: 'Code label' });

    expect(tab.getAttribute('title')).toBe('Switch to code');
  });
});
