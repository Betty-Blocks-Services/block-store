export interface PendingFieldWrite {
  cancel: () => void;
  flush: () => void;
}

type Unregister = () => void;

const pendingWrites = new Set<PendingFieldWrite>();

export const registerPendingFieldWrite = (
  entry: PendingFieldWrite,
): Unregister => {
  pendingWrites.add(entry);

  return () => {
    pendingWrites.delete(entry);
  };
};

export const flushPendingFieldWrites = (): void => {
  [...pendingWrites].forEach((entry) => entry.flush());
};

export const cancelPendingFieldWrites = (): void => {
  [...pendingWrites].forEach((entry) => entry.cancel());
};
