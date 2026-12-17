export const resolveOptionNameCommit = (
  candidate: string,
  currentName: string,
  isValid: (candidate: string) => boolean,
): string | null => {
  const trimmed = candidate.trim();

  if (trimmed === currentName || !isValid(trimmed)) return null;

  return trimmed;
};
