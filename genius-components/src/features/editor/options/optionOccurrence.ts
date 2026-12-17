import { parseJsonArray } from '@/lib/json/parseJson';
import {
  getOptionName,
  type OptionId,
  type OptionObject,
} from '@/lib/options/normalizedOptions';

const OPTION_ID_PATTERN = /^opt-(\d+)$/;

export const occurrenceOfOptionId = (
  paramsJson: string,
  id: OptionId,
): number | undefined => {
  const match = OPTION_ID_PATTERN.exec(id);
  if (match === null) return undefined;

  const index = Number(match[1]);
  const options = parseJsonArray<OptionObject>(paramsJson);
  if (options === null || index >= options.length) return undefined;

  const targetName = getOptionName(options[index] ?? {});

  return options
    .slice(0, index)
    .filter((option) => getOptionName(option ?? {}) === targetName).length;
};
