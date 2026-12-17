import { useState, type FormEvent, type ReactElement } from 'react';

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTextField,
  DialogTitle,
} from '@/ui';
import {
  isInteractionNameTaken,
  isValidInteractionName,
} from './interactionModel';

export interface AddInteractionModalProps {
  existingNames: Set<string>;
  onClose: () => void;
  onConfirm: (name: string) => void;
  open: boolean;
}

export const AddInteractionModal = ({
  existingNames,
  onClose,
  onConfirm,
  open,
}: AddInteractionModalProps): ReactElement => {
  const [name, setName] = useState('');

  const trimmedName = name.trim();
  const isNameValid = isValidInteractionName(trimmedName);
  const isNameTaken = isInteractionNameTaken(trimmedName, existingNames);
  const canSubmit = isNameValid && !isNameTaken;

  const handleClose = (): void => {
    setName('');
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (!canSubmit) return;

    onConfirm(trimmedName);
    setName('');
  };

  return (
    <Dialog onClose={handleClose} open={open}>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Add interaction</DialogTitle>
        <DialogContent>
          Interaction name — used as the identifier and permanent. This cannot
          be changed later. You can edit the label anytime.
          <DialogTextField autoFocus onChange={setName} value={name} />
          {trimmedName && !isNameValid && (
            <p className="mt-2 text-danger">
              Use a camelCase identifier starting with a letter.
            </p>
          )}
          {trimmedName && isNameValid && isNameTaken && (
            <p className="mt-2 text-danger">
              An interaction with this name already exists.
            </p>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} type="button">
            Cancel
          </Button>
          <Button disabled={!canSubmit} type="submit" variant="primary">
            Add
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
