const NON_NEGATIVE_INTEGER = /^\d+$/;

export const formatInteractionIndex = (index: number | undefined): string =>
  index === undefined ? '' : String(index);

export const parseInteractionIndex = (
  raw: string,
  current: number | undefined,
): number | undefined => {
  const trimmed = raw.trim();

  if (trimmed === '') return undefined;
  if (!NON_NEGATIVE_INTEGER.test(trimmed)) return current;

  return Number(trimmed);
};
