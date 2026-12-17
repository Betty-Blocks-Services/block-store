import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';

import { ThemeVariables } from '../ThemeVariables';

afterEach(() => {
  cleanup();
});

describe('ThemeVariables children', () => {
  test('renders the given children', () => {
    render(
      <ThemeVariables theme={{ color: 'red' }}>
        <span>content</span>
      </ThemeVariables>,
    );

    expect(screen.getByText('content')).toBeTruthy();
  });

  test('renders without children', () => {
    const { container } = render(<ThemeVariables theme={{ color: 'red' }} />);

    expect(container.firstChild).toBeInstanceOf(HTMLDivElement);
  });
});

describe('ThemeVariables theme flattening', () => {
  test('applies the flattened theme as inline CSS variables using the default prefix', () => {
    const { container } = render(
      <ThemeVariables theme={{ color: { primary: '#000' }, radius: '4px' }} />,
    );

    const wrapper = container.firstChild;

    expect(wrapper).toBeInstanceOf(HTMLDivElement);

    const style = wrapper instanceof HTMLElement ? wrapper.style : null;

    expect(style?.getPropertyValue('--color-primary')).toBe('#000');
    expect(style?.getPropertyValue('--radius')).toBe('4px');
  });

  test('applies the flattened theme using a custom prefix', () => {
    const { container } = render(
      <ThemeVariables prefix="--bb-" theme={{ color: 'red' }} />,
    );

    const wrapper = container.firstChild;
    const style = wrapper instanceof HTMLElement ? wrapper.style : null;

    expect(style?.getPropertyValue('--bb-color')).toBe('red');
    expect(style?.getPropertyValue('--color')).toBe('');
  });
});
