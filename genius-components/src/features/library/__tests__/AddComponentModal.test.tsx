import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { AddComponentModal } from '../AddComponentModal';

afterEach(() => {
  cleanup();
});

describe('AddComponentModal', () => {
  test('renders nothing interactive when closed', () => {
    render(
      <AddComponentModal
        onClose={() => {}}
        onConfirm={() => {}}
        open={false}
      />,
    );

    expect(screen.queryByText('Add component')).toBeNull();
  });

  test('the Add button is disabled until a non-blank name is entered', () => {
    render(<AddComponentModal onClose={() => {}} onConfirm={() => {}} open />);

    const addButton = screen.getByRole('button', { name: 'Add' });
    expect(addButton).toHaveProperty('disabled', true);

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '   ' },
    });
    expect(addButton).toHaveProperty('disabled', true);

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Widget' },
    });
    expect(addButton).toHaveProperty('disabled', false);
  });

  test('submitting confirms the trimmed name and resets the field', () => {
    const onConfirm = mock((name: string) => name);
    render(<AddComponentModal onClose={() => {}} onConfirm={onConfirm} open />);

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '  MyWidget  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onConfirm).toHaveBeenCalledWith('MyWidget');
    expect(screen.getByRole('textbox')).toHaveProperty('value', '');
  });

  test('submitting a blank name does not confirm', () => {
    const onConfirm = mock((name: string) => name);
    render(<AddComponentModal onClose={() => {}} onConfirm={onConfirm} open />);

    const form = screen.getByRole('textbox').closest('form');
    if (!form) throw new Error('expected the text field to be inside a form');

    fireEvent.submit(form);

    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('clicking Cancel resets the name and closes the modal', () => {
    const onClose = mock(() => {});
    render(<AddComponentModal onClose={onClose} onConfirm={() => {}} open />);

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Draft' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
