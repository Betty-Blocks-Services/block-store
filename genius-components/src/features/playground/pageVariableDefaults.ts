import { parseJsonObject } from '@/lib/json/parseJson';
import type { PageVariable, Widget } from '@/shared';

export const resolvePageVariableDefaults = (
  draft: Widget | null,
): Record<string, unknown> => {
  if (!draft) return {};

  const pagevariables = parseJsonObject<PageVariable>(draft.pagevariables);

  if (!pagevariables) return {};

  return Object.fromEntries(
    Object.entries(pagevariables).map(([key, pageVariable]) => [
      key,
      pageVariable.default,
    ]),
  );
};
