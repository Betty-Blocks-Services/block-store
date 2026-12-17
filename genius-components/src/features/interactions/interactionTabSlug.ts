import type { InteractionTab } from '@/stores/interactionEditorUiStore';

export const DEFAULT_INTERACTION_TAB: InteractionTab = 'details';

const TAB_SLUGS: Record<InteractionTab, string> = {
  arguments: 'arguments',
  details: 'details',
  function: 'function',
  options: 'options',
};

export const interactionTabToSlug = (tab: InteractionTab): string =>
  TAB_SLUGS[tab];

const TAB_SLUG_ENTRIES = Object.entries(TAB_SLUGS) as [
  InteractionTab,
  string,
][];

export const parseInteractionTabSlug = (
  slug: string,
): InteractionTab | null => {
  const match = TAB_SLUG_ENTRIES.find(([, value]) => value === slug);

  return match ? match[0] : null;
};
