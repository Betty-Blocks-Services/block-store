import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTextField,
  DialogTitle,
} from '../Dialog';

afterEach(() => {
  cleanup();
});

const DialogHarness = ({ onClose }: { onClose: () => void }): ReactElement => {
  const [open, setOpen] = useState(false);

  const handleClose = (): void => {
    setOpen(false);
    onClose();
  };

  return (
    <div>
      <button onClick={() => setOpen(true)} type="button">
        Open dialog
      </button>
      <Dialog onClose={handleClose} open={open}>
        <DialogTitle>Delete widget</DialogTitle>
        <DialogContent>Are you sure?</DialogContent>
        <DialogActions>
          <button onClick={handleClose} type="button">
            Close
          </button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

describe('Dialog portal rendering', () => {
  test('renders its content into document.body rather than the RTL container', () => {
    const { container } = render(
      <Dialog onClose={() => {}} open>
        <DialogContent>Portal content</DialogContent>
      </Dialog>,
    );

    const dialog = screen.getByRole('dialog');

    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);
  });

  test('renders nothing when closed', () => {
    render(
      <Dialog onClose={() => {}} open={false}>
        <DialogContent>Hidden content</DialogContent>
      </Dialog>,
    );

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Dialog focus management', () => {
  test('moves focus into the dialog surface on open', () => {
    render(
      <Dialog onClose={() => {}} open>
        <DialogContent>Are you sure?</DialogContent>
      </Dialog>,
    );

    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  test('restores focus to the trigger element once the dialog closes', () => {
    const handleClose = mock(() => {});

    render(<DialogHarness onClose={handleClose} />);

    const triggerButton = screen.getByRole('button', { name: 'Open dialog' });
    triggerButton.focus();
    expect(document.activeElement).toBe(triggerButton);

    fireEvent.click(triggerButton);
    expect(document.activeElement).toBe(screen.getByRole('dialog'));

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(triggerButton);
  });
});

describe('Dialog keyboard contract', () => {
  test('Escape calls onClose', () => {
    const handleClose = mock(() => {});

    render(
      <Dialog onClose={handleClose} open>
        <DialogContent>Are you sure?</DialogContent>
      </Dialog>,
    );

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  test('Escape does nothing while closed', () => {
    const handleClose = mock(() => {});

    render(
      <Dialog onClose={handleClose} open={false}>
        <DialogContent>Are you sure?</DialogContent>
      </Dialog>,
    );

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(handleClose).not.toHaveBeenCalled();
  });

  test('Tab on the last focusable element wraps to the first', () => {
    render(
      <Dialog onClose={() => {}} open>
        <DialogContent>
          <button type="button">First</button>
          <button type="button">Last</button>
        </DialogContent>
      </Dialog>,
    );

    const firstButton = screen.getByRole('button', { name: 'First' });
    const lastButton = screen.getByRole('button', { name: 'Last' });

    lastButton.focus();
    fireEvent.keyDown(lastButton, { key: 'Tab' });

    expect(document.activeElement).toBe(firstButton);
  });

  test('Shift+Tab on the first focusable element wraps to the last', () => {
    render(
      <Dialog onClose={() => {}} open>
        <DialogContent>
          <button type="button">First</button>
          <button type="button">Last</button>
        </DialogContent>
      </Dialog>,
    );

    const firstButton = screen.getByRole('button', { name: 'First' });
    const lastButton = screen.getByRole('button', { name: 'Last' });

    firstButton.focus();
    fireEvent.keyDown(firstButton, { key: 'Tab', shiftKey: true });

    expect(document.activeElement).toBe(lastButton);
  });
});

describe('Dialog overlay click contract', () => {
  test('clicking the overlay backdrop calls onClose', () => {
    const handleClose = mock(() => {});

    render(
      <Dialog onClose={handleClose} open>
        <DialogContent>Are you sure?</DialogContent>
      </Dialog>,
    );

    fireEvent.click(screen.getByRole('presentation'));

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  test('clicking inside the dialog surface does not call onClose', () => {
    const handleClose = mock(() => {});

    render(
      <Dialog onClose={handleClose} open>
        <DialogTitle>Delete widget</DialogTitle>
        <DialogContent>Are you sure?</DialogContent>
      </Dialog>,
    );

    fireEvent.click(screen.getByText('Delete widget'));
    fireEvent.click(screen.getByRole('dialog'));

    expect(handleClose).not.toHaveBeenCalled();
  });
});

describe('Dialog slot components', () => {
  test('renders title, content, and actions slots', () => {
    render(
      <Dialog onClose={() => {}} open>
        <DialogTitle>Delete widget</DialogTitle>
        <DialogContent>This cannot be undone.</DialogContent>
        <DialogActions>
          <button type="button">Confirm</button>
        </DialogActions>
      </Dialog>,
    );

    expect(screen.getByRole('heading', { name: 'Delete widget' })).toBeTruthy();
    expect(screen.getByText('This cannot be undone.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeTruthy();
  });

  test('DialogTextField reports value changes as plain strings', () => {
    const handleChange = mock<(value: string) => void>(() => {});

    render(
      <Dialog onClose={() => {}} open>
        <DialogTextField
          aria-label="Widget name"
          onChange={handleChange}
          value="widget-a"
        />
      </Dialog>,
    );

    const input = screen.getByLabelText('Widget name');
    expect(input).toHaveProperty('value', 'widget-a');

    fireEvent.change(input, { target: { value: 'widget-b' } });

    expect(handleChange).toHaveBeenCalledWith('widget-b');
  });
});
