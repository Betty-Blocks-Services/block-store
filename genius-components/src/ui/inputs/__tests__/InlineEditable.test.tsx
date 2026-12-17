import { afterEach, describe, expect, jest, mock, test } from 'bun:test';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';

import {
  cancelPendingFieldWrites,
  flushPendingFieldWrites,
  FIELD_WRITE_DEBOUNCE_MS,
} from '@/lib/fields';
import { InlineEditable } from '../InlineEditable';

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe('InlineEditable display mode', () => {
  test('renders a display element with the value when not editing', () => {
    render(<InlineEditable setValue={() => {}} value="Hello" />);

    expect(screen.getByText('Hello')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('renders a single-space placeholder when the value is empty', () => {
    const { container } = render(
      <InlineEditable setValue={() => {}} value="" />,
    );

    const valueSpan = container.querySelector('span.truncate');

    expect(valueSpan?.textContent).toBe(' ');
  });

  test('clicking the display element enters edit mode', () => {
    render(<InlineEditable setValue={() => {}} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));

    expect(screen.getByRole('textbox')).toBeTruthy();
  });
});

describe('InlineEditable field element', () => {
  test('renders an input when multiline is false', () => {
    render(<InlineEditable setValue={() => {}} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));

    expect(screen.getByRole('textbox').tagName).toBe('INPUT');
  });

  test('renders a textarea with rows={4} when multiline is true', () => {
    render(<InlineEditable multiline setValue={() => {}} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));

    const field = screen.getByRole('textbox');

    expect(field.tagName).toBe('TEXTAREA');
    expect(field.getAttribute('rows')).toBe('4');
  });

  test('typing updates the field locally without calling setValue synchronously', () => {
    const setValue = mock<(value: string) => void>(() => {});

    render(<InlineEditable setValue={setValue} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });

    expect(screen.getByRole('textbox')).toHaveProperty('value', 'Hello there');
    expect(setValue).not.toHaveBeenCalled();
  });
});

describe('InlineEditable write-side debounce', () => {
  test('commits the typed value 250ms after the last keystroke', () => {
    const setValue = mock<(value: string) => void>(() => {});

    render(<InlineEditable setValue={setValue} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));

    jest.useFakeTimers();
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });

    expect(setValue).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(FIELD_WRITE_DEBOUNCE_MS);
    });

    expect(setValue).toHaveBeenCalledWith('Hello there');
  });

  test('blurring the field flushes a pending debounced commit immediately', () => {
    const setValue = mock<(value: string) => void>(() => {});

    render(<InlineEditable setValue={setValue} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });
    fireEvent.blur(screen.getByRole('textbox'));

    expect(setValue).toHaveBeenCalledWith('Hello there');
  });

  test('pressing Enter flushes a pending debounced commit and exits edit mode', () => {
    const setValue = mock<(value: string) => void>(() => {});

    render(<InlineEditable setValue={setValue} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });

    expect(setValue).toHaveBeenCalledWith('Hello there');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('a keyboard save (flushPendingFieldWrites) commits the last typed character without a blur', () => {
    const setValue = mock<(value: string) => void>(() => {});

    render(<InlineEditable setValue={setValue} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });

    act(() => {
      flushPendingFieldWrites();
    });

    expect(setValue).toHaveBeenCalledWith('Hello there');
    expect(screen.getByRole('textbox')).toHaveProperty('value', 'Hello there');
  });

  test('a discard (cancelPendingFieldWrites) drops the in-flight edit without committing', () => {
    const setValue = mock<(value: string) => void>(() => {});

    render(<InlineEditable setValue={setValue} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });

    act(() => {
      cancelPendingFieldWrites();
    });

    expect(setValue).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveProperty('value', 'Hello');
  });

  test('an external value change while a write is pending does not clobber the in-flight edit', () => {
    const setValue = mock<(value: string) => void>(() => {});

    const { rerender } = render(
      <InlineEditable setValue={setValue} value="Hello" />,
    );

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });

    rerender(<InlineEditable setValue={setValue} value="Reverted" />);

    expect(screen.getByRole('textbox')).toHaveProperty('value', 'Hello there');
  });

  test('an external value change (e.g. revert) after the pending write settles overwrites the field', () => {
    const setValue = mock<(value: string) => void>(() => {});

    const { rerender } = render(
      <InlineEditable setValue={setValue} value="Hello" />,
    );

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });
    fireEvent.blur(screen.getByRole('textbox'));

    rerender(<InlineEditable setValue={setValue} value="Hello there" />);
    fireEvent.click(screen.getByText('Hello there'));

    rerender(<InlineEditable setValue={setValue} value="Reverted" />);

    expect(screen.getByRole('textbox')).toHaveProperty('value', 'Reverted');
  });

  test('unmounting the field while an edit is pending flushes the commit', () => {
    const setValue = mock<(value: string) => void>(() => {});

    const { unmount } = render(
      <InlineEditable setValue={setValue} value="Hello" />,
    );

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Hello there' },
    });

    unmount();

    expect(setValue).toHaveBeenCalledWith('Hello there');
  });
});

describe('InlineEditable exit-edit contract', () => {
  test('Enter exits edit mode for the single-line input', () => {
    render(<InlineEditable setValue={() => {}} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });

    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('blur exits edit mode for the single-line input', () => {
    render(<InlineEditable setValue={() => {}} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.blur(screen.getByRole('textbox'));

    expect(screen.queryByRole('textbox')).toBeNull();
  });

  test('Enter does not exit edit mode for the textarea', () => {
    render(<InlineEditable multiline setValue={() => {}} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });

    expect(screen.getByRole('textbox')).toBeTruthy();
  });

  test('blur exits edit mode for the textarea', () => {
    render(<InlineEditable multiline setValue={() => {}} value="Hello" />);

    fireEvent.click(screen.getByText('Hello'));
    fireEvent.blur(screen.getByRole('textbox'));

    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('InlineEditable optional decoration', () => {
  test('renders a label element when label is given', () => {
    const { container } = render(
      <InlineEditable label="Widget name" setValue={() => {}} value="Hello" />,
    );

    const label = container.querySelector('label');

    expect(label?.textContent).toBe('Widget name');
  });

  test('does not render a label element when label is omitted', () => {
    const { container } = render(
      <InlineEditable setValue={() => {}} value="Hello" />,
    );

    expect(container.querySelector('label')).toBeNull();
  });

  test('renders the pencil icon when showEditIcon is true', () => {
    const { container } = render(
      <InlineEditable setValue={() => {}} showEditIcon value="Hello" />,
    );

    expect(container.querySelector('svg')).toBeTruthy();
  });

  test('does not render the pencil icon when showEditIcon is false', () => {
    const { container } = render(
      <InlineEditable setValue={() => {}} value="Hello" />,
    );

    expect(container.querySelector('svg')).toBeNull();
  });
});
