import type { EditorTab } from '@/lib/changes';
import type { CodeSubTab } from '@/stores/editorUiStore';

export interface TabSelection {
  codeSubTab?: CodeSubTab;
  tab: EditorTab;
}

export const DEFAULT_TAB: EditorTab = 'metadata';

const CODE_SUBTAB_ENTRIES: [CodeSubTab, string][] = [
  ['jss', 'code-jss'],
  ['jsx', 'code-jsx'],
  ['packages', 'code-packages'],
];

const TAB_ENTRIES: [EditorTab, string][] = [
  ['data', 'data'],
  ['example', 'example'],
  ['options', 'options'],
  ['prefab', 'prefabs'],
];

export const tabSelectionToSlug = ({
  codeSubTab,
  tab,
}: TabSelection): string | null => {
  if (tab === 'code') {
    const match = CODE_SUBTAB_ENTRIES.find(
      ([key]) => key === (codeSubTab ?? 'jss'),
    );

    return match ? match[1] : null;
  }

  const match = TAB_ENTRIES.find(([key]) => key === tab);

  return match ? match[1] : null;
};

export const parseTabSlug = (slug: string): TabSelection | null => {
  const codeMatch = CODE_SUBTAB_ENTRIES.find(([, value]) => value === slug);

  if (codeMatch) {
    return { codeSubTab: codeMatch[0], tab: 'code' };
  }

  const tabMatch = TAB_ENTRIES.find(([, value]) => value === slug);

  if (tabMatch) {
    return { tab: tabMatch[0] };
  }

  return null;
};
