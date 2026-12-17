import type { Interaction } from '../../shared/interaction';

export const normalizeReadonlyInteractions = (
  interactions: Interaction[],
): Interaction[] =>
  interactions.map((interaction, position) =>
    interaction.index === undefined
      ? { ...interaction, index: position }
      : interaction,
  );
