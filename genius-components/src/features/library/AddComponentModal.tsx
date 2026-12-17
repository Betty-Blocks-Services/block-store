import { useState, type FormEvent, type ReactElement } from 'react';

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTextField,
  DialogTitle,
} from '@/ui';

export interface AddComponentModalProps {
  onClose: () => void;
  onConfirm: (name: string) => void;
  open: boolean;
}

export const AddComponentModal = ({
  onClose,
  onConfirm,
  open,
}: AddComponentModalProps): ReactElement => {
  const [name, setName] = useState('');

  const isNameValid = name.trim().length > 0;

  const handleClose = (): void => {
    setName('');
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (!isNameValid) return;

    onConfirm(name.trim());
    setName('');
  };

  return (
    <Dialog onClose={handleClose} open={open}>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Add component</DialogTitle>
        <DialogContent>
          Component name — used in code as &lt;Name /&gt; and permanent. This
          cannot be changed later. You can edit the display name anytime.
          <DialogTextField autoFocus onChange={setName} value={name} />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} type="button">
            Cancel
          </Button>
          <Button disabled={!isNameValid} type="submit" variant="primary">
            Add
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
