import {
  getOptionName,
  type NormalizedOptions,
  type OptionsContainer,
} from '@/lib/options/normalizedOptions';

export const findContainerOfOption = (
  layout: NormalizedOptions,
  id: string,
): OptionsContainer | undefined =>
  layout.containers.find((container) => container.memberIds.includes(id));

export const isNameTaken = (
  layout: NormalizedOptions,
  candidate: string,
  exclude?: string,
): boolean => {
  if (candidate === '') {
    return false;
  }

  return [...layout.optionsById.entries()].some(
    ([id, option]) => id !== exclude && getOptionName(option) === candidate,
  );
};

export const clampPosition = (parsed: number, memberCount: number): number =>
  Math.min(Math.max(parsed, 1), memberCount || 1);
