import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { icons, IconPicker } from '../IconPicker';

afterEach(() => {
  cleanup();
});

describe('IconPicker trigger', () => {
  test('shows the placeholder text and label when no value is set', () => {
    render(<IconPicker onChange={() => {}} />);

    const trigger = screen.getByRole('button', { name: 'Pick an icon' });

    expect(trigger.textContent).toContain('Pick an icon');
  });

  test('shows the selected icon image and label when a value is set', () => {
    render(<IconPicker onChange={() => {}} value="ButtonIcon" />);

    const trigger = screen.getByRole('button', {
      name: 'Change icon (ButtonIcon)',
    });

    const image = trigger.querySelector('img');

    expect(image?.getAttribute('src')).toBe(`/icons/${icons.ButtonIcon}`);
  });
});

describe('IconPicker popover', () => {
  test('opens a grid with one image per icon entry on trigger click', () => {
    render(<IconPicker onChange={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick an icon' }));

    expect(screen.getAllByRole('img')).toHaveLength(Object.keys(icons).length);
    expect(screen.getByRole('img', { name: 'ButtonIcon' })).toBeTruthy();
  });

  test('clicking a grid image fires onChange and closes the popover', () => {
    const handleChange = mock<(icon: string) => void>(() => {});

    render(<IconPicker onChange={handleChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick an icon' }));
    fireEvent.click(screen.getByRole('img', { name: 'ButtonIcon' }));

    expect(handleChange).toHaveBeenCalledWith('ButtonIcon');
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  test('Escape closes the popover', () => {
    render(<IconPicker onChange={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick an icon' }));
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  test('pointerdown outside the trigger and grid closes the popover', () => {
    render(<IconPicker onChange={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick an icon' }));
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0);

    fireEvent.pointerDown(document.body);

    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  test('pointerdown inside the trigger does not close the popover', () => {
    render(<IconPicker onChange={() => {}} />);

    const trigger = screen.getByRole('button', { name: 'Pick an icon' });
    fireEvent.click(trigger);
    fireEvent.pointerDown(trigger);

    expect(screen.getAllByRole('img').length).toBeGreaterThan(0);
  });

  test('pointerdown inside the grid does not close the popover', () => {
    render(<IconPicker onChange={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pick an icon' }));
    fireEvent.pointerDown(screen.getByRole('img', { name: 'ButtonIcon' }));

    expect(screen.getAllByRole('img').length).toBeGreaterThan(0);
  });

  test('marks the selected image with border-accent and the rest with border-border', () => {
    render(<IconPicker onChange={() => {}} value="ButtonIcon" />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Change icon (ButtonIcon)' }),
    );

    const selectedImage = screen.getByRole('img', { name: 'ButtonIcon' });
    const otherImage = screen.getByRole('img', { name: 'CheckboxIcon' });

    expect(selectedImage.className).toContain('border-accent');
    expect(otherImage.className).toContain('border-border');
    expect(otherImage.className).not.toContain('border-accent');
  });
});
