import type { Interaction } from './interaction';

export const compareInteractionIndex = (
  a: Interaction,
  b: Interaction,
): number => {
  if (a.index !== undefined && b.index !== undefined) return a.index - b.index;
  if (a.index !== undefined) return -1;
  if (b.index !== undefined) return 1;

  return 0;
};

export const compareInteractionOrder = (
  a: Interaction,
  b: Interaction,
): number => {
  const byIndex = compareInteractionIndex(a, b);

  return byIndex !== 0 ? byIndex : a.name.localeCompare(b.name);
};

export const sortInteractionsByOrder = (list: Interaction[]): Interaction[] =>
  [...list].sort(compareInteractionOrder);

export const omitInteractionIndex = (interaction: Interaction): Interaction => {
  const { index: _index, ...rest } = interaction;

  return rest;
};
