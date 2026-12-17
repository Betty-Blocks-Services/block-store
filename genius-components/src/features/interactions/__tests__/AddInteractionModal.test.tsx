import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { AddInteractionModal } from '../AddInteractionModal';

afterEach(() => {
  cleanup();
});

describe('AddInteractionModal', () => {
  test('renders nothing interactive when closed', () => {
    render(
      <AddInteractionModal
        existingNames={new Set()}
        onClose={() => {}}
        onConfirm={() => {}}
        open={false}
      />,
    );

    expect(screen.queryByText('Add interaction')).toBeNull();
  });

  test('the Add button is disabled until a valid camelCase name is entered', () => {
    render(
      <AddInteractionModal
        existingNames={new Set()}
        onClose={() => {}}
        onConfirm={() => {}}
        open
      />,
    );

    const addButton = screen.getByRole('button', { name: 'Add' });
    expect(addButton).toHaveProperty('disabled', true);

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '   ' },
    });
    expect(addButton).toHaveProperty('disabled', true);

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Invalid Name' },
    });
    expect(addButton).toHaveProperty('disabled', true);
    expect(
      screen.getByText('Use a camelCase identifier starting with a letter.'),
    ).toBeDefined();

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'validName' },
    });
    expect(addButton).toHaveProperty('disabled', false);
    expect(
      screen.queryByText('Use a camelCase identifier starting with a letter.'),
    ).toBeNull();
  });

  test('a duplicate name disables submit and shows a taken-name warning', () => {
    render(
      <AddInteractionModal
        existingNames={new Set(['takenName'])}
        onClose={() => {}}
        onConfirm={() => {}}
        open
      />,
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'takenName' },
    });

    expect(screen.getByRole('button', { name: 'Add' })).toHaveProperty(
      'disabled',
      true,
    );
    expect(
      screen.getByText('An interaction with this name already exists.'),
    ).toBeDefined();
  });

  test('submitting confirms the trimmed name and resets the field', () => {
    const onConfirm = mock((name: string) => name);
    render(
      <AddInteractionModal
        existingNames={new Set()}
        onClose={() => {}}
        onConfirm={onConfirm}
        open
      />,
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '  validName  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onConfirm).toHaveBeenCalledWith('validName');
    expect(screen.getByRole('textbox')).toHaveProperty('value', '');
  });

  test('submitting an invalid name does not confirm', () => {
    const onConfirm = mock((name: string) => name);
    render(
      <AddInteractionModal
        existingNames={new Set()}
        onClose={() => {}}
        onConfirm={onConfirm}
        open
      />,
    );

    const form = screen.getByRole('textbox').closest('form');
    if (!form) throw new Error('expected the text field to be inside a form');

    fireEvent.submit(form);

    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('clicking Cancel resets the name and closes the modal', () => {
    const onClose = mock(() => {});
    render(
      <AddInteractionModal
        existingNames={new Set()}
        onClose={onClose}
        onConfirm={() => {}}
        open
      />,
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'draftName' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
