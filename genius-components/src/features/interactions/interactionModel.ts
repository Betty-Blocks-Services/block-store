import type {
  Interaction,
  InteractionArgument,
  InteractionOption,
  InteractionOptionMeta,
} from '@/shared';

export type InteractionUpdater = (current: Interaction) => Interaction;

const INTERACTION_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9]*$/;

export const buildDefaultInteraction = (name: string): Interaction => ({
  arguments: [],
  description: '',
  function: '() => {}',
  label: name,
  name,
  options: [],
  type: 'NATIVE',
  version: '1.0',
});

export const isValidInteractionName = (name: string): boolean =>
  INTERACTION_NAME_PATTERN.test(name.trim());

export const isInteractionNameTaken = (
  name: string,
  existingNames: Set<string>,
): boolean => existingNames.has(name.trim());

const renameInOptions = (
  options: InteractionOption[],
  previousName: string,
  nextName: string,
): InteractionOption[] =>
  options.map((option) => {
    const name = option.name === previousName ? nextName : option.name;
    const meta =
      option.meta.source === previousName
        ? { ...option.meta, source: nextName }
        : option.meta;

    const dependsOn = option.configuration?.dependsOn;
    const referencesRenamedOption = dependsOn?.some(
      (dependency) => dependency.option === previousName,
    );
    const configuration = referencesRenamedOption
      ? {
          ...option.configuration,
          dependsOn: dependsOn?.map((dependency) =>
            dependency.option === previousName
              ? { ...dependency, option: nextName }
              : dependency,
          ),
        }
      : option.configuration;

    return {
      ...option,
      ...(configuration ? { configuration } : {}),
      meta,
      name,
    };
  });

const renameInArguments = (
  interactionArguments: InteractionArgument[],
  previousName: string,
  nextName: string,
): InteractionArgument[] =>
  interactionArguments.map((argument) =>
    argument.option === previousName
      ? { ...argument, option: nextName }
      : argument,
  );

export const isOptionNameTaken = (
  interaction: Interaction,
  name: string,
  excludingName?: string,
): boolean =>
  interaction.options.some(
    (option) => option.name === name && option.name !== excludingName,
  );

export const makeUniqueOptionName = (
  existingNames: Set<string>,
  base = 'newOption',
): string => {
  if (!existingNames.has(base)) return base;

  let index = 2;
  while (existingNames.has(`${base}${index}`)) {
    index += 1;
  }

  return `${base}${index}`;
};

export const canRenameOption = (
  interaction: Interaction,
  previousName: string,
  nextName: string,
): boolean => {
  const trimmed = nextName.trim();

  return (
    trimmed.length > 0 && !isOptionNameTaken(interaction, trimmed, previousName)
  );
};

export const renameOption = (
  interaction: Interaction,
  previousName: string,
  nextName: string,
): Interaction => ({
  ...interaction,
  arguments: renameInArguments(interaction.arguments, previousName, nextName),
  options: renameInOptions(interaction.options, previousName, nextName),
});

export const addOption = (
  interaction: Interaction,
  name: string,
): Interaction => ({
  ...interaction,
  options: [
    ...interaction.options,
    { info: '', label: '', meta: { type: '' }, name },
  ],
});

const clearOptionSource = (
  meta: InteractionOptionMeta,
): InteractionOptionMeta => {
  const nextMeta: InteractionOptionMeta = { ...meta };
  delete nextMeta.source;

  return nextMeta;
};

const dropOptionConfiguration = (
  option: InteractionOption,
): InteractionOption => {
  const nextOption: InteractionOption = { ...option };
  delete nextOption.configuration;

  return nextOption;
};

const cleanupRemovedOptionReferences = (
  options: InteractionOption[],
  removedName: string,
): InteractionOption[] =>
  options.map((option) => {
    const meta =
      option.meta.source === removedName
        ? clearOptionSource(option.meta)
        : option.meta;

    const dependsOn = option.configuration?.dependsOn;
    if (!dependsOn) return { ...option, meta };

    const filteredDependsOn = dependsOn.filter(
      (dependency) => dependency.option !== removedName,
    );

    if (filteredDependsOn.length === dependsOn.length) {
      return { ...option, meta };
    }

    if (filteredDependsOn.length === 0) {
      return dropOptionConfiguration({ ...option, meta });
    }

    return {
      ...option,
      configuration: { ...option.configuration, dependsOn: filteredDependsOn },
      meta,
    };
  });

export const removeOption = (
  interaction: Interaction,
  name: string,
): Interaction => ({
  ...interaction,
  options: cleanupRemovedOptionReferences(
    interaction.options.filter((option) => option.name !== name),
    name,
  ),
});

export const updateOptionField = (
  interaction: Interaction,
  name: string,
  patch: Partial<Pick<InteractionOption, 'info' | 'label'>>,
): Interaction => ({
  ...interaction,
  options: interaction.options.map((option) =>
    option.name === name ? { ...option, ...patch } : option,
  ),
});

export const updateOptionMetaType = (
  interaction: Interaction,
  name: string,
  type: string,
): Interaction => ({
  ...interaction,
  options: interaction.options.map((option) =>
    option.name === name
      ? { ...option, meta: { ...option.meta, type } }
      : option,
  ),
});

const clearOptionRequired = (option: InteractionOption): InteractionOption => {
  if (!option.meta.validations) return option;

  const nextMeta: InteractionOptionMeta = { ...option.meta };
  delete nextMeta.validations;

  return { ...option, meta: nextMeta };
};

const setOptionRequiredTrue = (
  option: InteractionOption,
): InteractionOption => ({
  ...option,
  meta: {
    ...option.meta,
    validations: { ...option.meta.validations, required: true },
  },
});

export const setOptionRequired = (
  interaction: Interaction,
  name: string,
  required: boolean,
): Interaction => ({
  ...interaction,
  options: interaction.options.map((option) => {
    if (option.name !== name) return option;

    return required
      ? setOptionRequiredTrue(option)
      : clearOptionRequired(option);
  }),
});

const clearOptionHidden = (option: InteractionOption): InteractionOption => {
  if (option.meta.hidden === undefined) return option;

  const nextMeta: InteractionOptionMeta = { ...option.meta };
  delete nextMeta.hidden;

  return { ...option, meta: nextMeta };
};

export const setOptionHidden = (
  interaction: Interaction,
  name: string,
  hidden: boolean,
): Interaction => ({
  ...interaction,
  options: interaction.options.map((option) => {
    if (option.name !== name) return option;

    return hidden
      ? { ...option, meta: { ...option.meta, hidden: true } }
      : clearOptionHidden(option);
  }),
});

export const addArgument = (interaction: Interaction): Interaction => ({
  ...interaction,
  arguments: [...interaction.arguments, { option: '', type: '' }],
});

export const removeArgument = (
  interaction: Interaction,
  index: number,
): Interaction => ({
  ...interaction,
  arguments: interaction.arguments.filter((_argument, i) => i !== index),
});

export const updateArgumentField = (
  interaction: Interaction,
  index: number,
  patch: Partial<InteractionArgument>,
): Interaction => ({
  ...interaction,
  arguments: interaction.arguments.map((argument, i) =>
    i === index ? { ...argument, ...patch } : argument,
  ),
});

export const isArgumentOptionDangling = (
  interaction: Interaction,
  optionName: string,
): boolean =>
  optionName.trim().length > 0 &&
  !interaction.options.some((option) => option.name === optionName);

export const listDanglingArguments = (
  interaction: Interaction,
): InteractionArgument[] =>
  interaction.arguments.filter((argument) =>
    isArgumentOptionDangling(interaction, argument.option),
  );
