import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';

export interface ParsedOptions {
  categories: WidgetOptionsCategory[];
  options: WidgetParam[];
}

export interface OptionGroup {
  expanded?: boolean;
  label: string;
  options: WidgetParam[];
}

const UNGROUPED_LABEL = 'Ungrouped';

export const parseOptions = (draft: Widget): ParsedOptions | null => {
  try {
    const options: WidgetParam[] = JSON.parse(draft.params || '[]');
    const categories: WidgetOptionsCategory[] = JSON.parse(
      draft.optionsCategories || '[]',
    );
    return { categories, options };
  } catch {
    return null;
  }
};

export const groupOptions = ({
  categories,
  options,
}: ParsedOptions): OptionGroup[] => {
  const grouped = new Set<string>();

  const namedGroups = categories.map((category) => {
    const members = category.members
      .map((name) => options.find((option) => option.name === name))
      .filter((option): option is WidgetParam => Boolean(option))
      .filter((option) => !grouped.has(option.name));

    members.forEach((option) => grouped.add(option.name));

    return {
      expanded: category.expanded,
      label: category.label,
      options: members,
    };
  });

  const ungrouped = options.filter((option) => !grouped.has(option.name));

  return ungrouped.length > 0
    ? [...namedGroups, { label: UNGROUPED_LABEL, options: ungrouped }]
    : namedGroups;
};
