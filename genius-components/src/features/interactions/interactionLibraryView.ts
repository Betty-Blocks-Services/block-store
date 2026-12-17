import { compareInteractionIndex, type Interaction } from '@/shared';

export interface GroupInteractionsOptions {
  searchQuery: string;
}

export const groupByType = (
  interactions: Interaction[],
): Record<string, Interaction[]> =>
  interactions.reduce<Record<string, Interaction[]>>((groups, interaction) => {
    const type = interaction.type || 'Other';
    groups[type] = [...(groups[type] ?? []), interaction];
    return groups;
  }, {});

export const matchesInteractionSearch = (
  interaction: Interaction,
  query: string,
): boolean => {
  const term = query.trim().toLowerCase();

  if (!term) return true;

  return [interaction.name, interaction.label, interaction.description]
    .filter((value): value is string => Boolean(value))
    .some((value) => value.toLowerCase().includes(term));
};

export const groupInteractions = (
  interactions: Interaction[],
  { searchQuery }: GroupInteractionsOptions,
): [string, Interaction[]][] => {
  const filtered = interactions.filter((interaction) =>
    matchesInteractionSearch(interaction, searchQuery),
  );

  return Object.entries(groupByType(filtered)).sort(([a], [b]) =>
    a.localeCompare(b),
  );
};

export const sortInteractionsForLibrary = (
  interactions: Interaction[],
): Interaction[] =>
  [...interactions].sort((a, b) => {
    const byIndex = compareInteractionIndex(a, b);

    return byIndex !== 0
      ? byIndex
      : (a.label || a.name).localeCompare(b.label || b.name);
  });
