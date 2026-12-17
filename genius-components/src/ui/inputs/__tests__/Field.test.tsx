import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';

import { Field } from '../Field';
import { SearchInput } from '../SearchInput';
import { TextInput } from '../TextInput';

afterEach(() => {
  cleanup();
});

describe('Field label association', () => {
  test('associates the label with the field via matching htmlFor/id', () => {
    render(
      <Field htmlFor="widget-name" label="Name">
        <input id="widget-name" />
      </Field>,
    );

    expect(screen.getByLabelText('Name')).toBeTruthy();
  });

  test('does not associate the label when htmlFor and the child id diverge', () => {
    render(
      <Field htmlFor="widget-name" label="Name">
        <input id="something-else" />
      </Field>,
    );

    expect(screen.queryByLabelText('Name')).toBeNull();
  });
});

describe('Field helper text precedence', () => {
  test('renders the hint when no error is present', () => {
    render(
      <Field hint="Used in the generated markup" label="Name">
        <input />
      </Field>,
    );

    const hint = screen.getByText('Used in the generated markup');

    expect(hint.className).toContain('text-text-secondary');
  });

  test('prefers the error over the hint when both are present', () => {
    render(
      <Field
        error="Name is required"
        hint="Used in the generated markup"
        label="Name"
      >
        <input />
      </Field>,
    );

    expect(screen.queryByText('Used in the generated markup')).toBeNull();

    const error = screen.getByText('Name is required');

    expect(error.className).toContain('text-danger');
  });

  test('renders no helper text when neither hint nor error is present', () => {
    const { container } = render(
      <Field label="Name">
        <input />
      </Field>,
    );

    expect(container.querySelector('p')).toBeNull();
  });
});

describe('TextInput smoke', () => {
  test('renders a text input by default', () => {
    render(<TextInput aria-label="Name" />);

    const input = screen.getByLabelText('Name');

    expect(input.getAttribute('type')).toBe('text');
  });

  test('applies the small size classes', () => {
    render(<TextInput aria-label="Name" size="small" />);

    expect(screen.getByLabelText('Name').className).toContain('text-sm');
  });
});

describe('SearchInput smoke', () => {
  test('renders a search input with a leading icon', () => {
    const { container } = render(<SearchInput aria-label="Search widgets" />);

    const input = screen.getByLabelText('Search widgets');

    expect(input.getAttribute('type')).toBe('search');
    expect(container.querySelector('svg')).toBeTruthy();
  });
});
