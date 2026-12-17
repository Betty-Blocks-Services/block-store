import type { Interaction, InteractionOption } from '@/shared';

export type InteractionRevertGroupId =
  | 'arguments'
  | 'details'
  | 'function'
  | 'options';

export type InteractionDetailField = 'description' | 'index' | 'label';

export type InteractionRevertTarget =
  | { field: InteractionDetailField; group: 'details' }
  | { group: 'function' }
  | { group: 'options'; name: string };

const GROUP_REVERT_PATCH: Record<
  InteractionRevertGroupId,
  (pristine: Interaction) => Partial<Interaction>
> = {
  arguments: (pristine) => ({
    arguments: structuredClone(pristine.arguments),
  }),
  details: (pristine) => ({
    description: pristine.description,
    index: pristine.index,
    label: pristine.label,
  }),
  function: (pristine) => ({ function: pristine.function }),
  options: (pristine) => ({ options: structuredClone(pristine.options) }),
};

export const computeGroupRevertPatch = (
  groupId: InteractionRevertGroupId,
  pristine: Interaction,
): Partial<Interaction> => GROUP_REVERT_PATCH[groupId](pristine);

const DETAIL_FIELD_REVERT_PATCH: Record<
  InteractionDetailField,
  (pristine: Interaction) => Partial<Interaction>
> = {
  description: (pristine) => ({ description: pristine.description }),
  index: (pristine) => ({ index: pristine.index }),
  label: (pristine) => ({ label: pristine.label }),
};

export const computeDetailFieldRevertPatch = (
  field: InteractionDetailField,
  pristine: Interaction,
): Partial<Interaction> => DETAIL_FIELD_REVERT_PATCH[field](pristine);

const countSurvivingPredecessors = (
  pristineOptions: InteractionOption[],
  draftOptions: InteractionOption[],
  pristineIndex: number,
): number => {
  const draftNames = new Set(draftOptions.map((option) => option.name));

  return pristineOptions
    .slice(0, pristineIndex)
    .filter((option) => draftNames.has(option.name)).length;
};

export const revertOptionByName = (
  pristineOptions: InteractionOption[],
  draftOptions: InteractionOption[],
  name: string,
): InteractionOption[] => {
  const pristineIndex = pristineOptions.findIndex(
    (option) => option.name === name,
  );
  const pristineOption =
    pristineIndex === -1 ? undefined : pristineOptions[pristineIndex];

  if (!pristineOption) {
    return draftOptions.filter((option) => option.name !== name);
  }

  const isPresentInDraft = draftOptions.some((option) => option.name === name);

  if (!isPresentInDraft) {
    const insertIndex = countSurvivingPredecessors(
      pristineOptions,
      draftOptions,
      pristineIndex,
    );

    const nextOptions = [...draftOptions];
    nextOptions.splice(insertIndex, 0, structuredClone(pristineOption));
    return nextOptions;
  }

  return draftOptions.map((option) =>
    option.name === name ? structuredClone(pristineOption) : option,
  );
};
