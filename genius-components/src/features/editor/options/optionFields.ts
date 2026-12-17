import {
  getOptionName,
  UNGROUPED_CONTAINER_ID,
  type OptionObject,
  type OptionsContainer,
} from '@/lib/options/normalizedOptions';

export interface OptionFields {
  description: string;
  label: string;
  name: string;
  type: string;
}

export const collapseKeyOf = (container: OptionsContainer): string =>
  container.isUngrouped ? UNGROUPED_CONTAINER_ID : container.label;

const OPTION_SORTABLE_PREFIX = 'opt:';

export const optionSortableId = (id: string): string =>
  `${OPTION_SORTABLE_PREFIX}${id}`;

export const isOptionSortableId = (sortableId: string): boolean =>
  sortableId.startsWith(OPTION_SORTABLE_PREFIX);

export const optionIdFromSortable = (sortableId: string): string =>
  sortableId.slice(OPTION_SORTABLE_PREFIX.length);

const FIRST_CLASS_KEYS = ['description', 'label', 'name', 'type'];

const getString = (value: unknown): string =>
  typeof value === 'string' ? value : '';

export const getOptionType = (option: OptionObject): string => {
  const type = getString(option.type);

  return type === '' ? 'string' : type;
};

export const getOptionLabel = (option: OptionObject): string =>
  getString(option.label);

export const getOptionDescription = (option: OptionObject): string =>
  getString(option.description);

export const getOptionRest = (option: OptionObject): OptionObject => {
  const rest: OptionObject = {};

  Object.keys(option)
    .filter((key) => !FIRST_CLASS_KEYS.includes(key))
    .forEach((key) => {
      rest[key] = option[key];
    });

  return rest;
};

export const composeOption = (
  fields: OptionFields,
  rest: OptionObject,
): OptionObject => {
  const option: OptionObject = {
    name: fields.name,
    type: fields.type,
    ...rest,
  };

  if (fields.label) {
    option.label = fields.label;
  }

  if (fields.description) {
    option.description = fields.description;
  }

  return option;
};

const getOptionFields = (option: OptionObject): OptionFields => ({
  description: getOptionDescription(option),
  label: getOptionLabel(option),
  name: getOptionName(option),
  type: getOptionType(option),
});

export const patchOptionFields = (
  source: OptionObject,
  patch: Partial<OptionFields>,
): OptionObject =>
  composeOption(
    { ...getOptionFields(source), ...patch },
    getOptionRest(source),
  );

export const patchOptionRest = (
  source: OptionObject,
  nextRest: OptionObject,
): OptionObject => composeOption(getOptionFields(source), nextRest);
