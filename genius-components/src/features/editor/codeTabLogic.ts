import type { FocusRequest, CodeSubTab } from '@/stores/editorUiStore';

import type { FieldConfig } from './fields';

export const CODE_SUB_TAB_BY_FIELD_KEY: Record<string, CodeSubTab> = {
  dependencies: 'packages',
  jss: 'jss',
  jsx: 'jsx',
};

export const resolveCodeSubTabForFocus = (
  focusRequest: FocusRequest | null,
): CodeSubTab | null => {
  if (!focusRequest || focusRequest.tab !== 'code') {
    return null;
  }

  return CODE_SUB_TAB_BY_FIELD_KEY[focusRequest.fieldKey] ?? null;
};

export const resolveActiveCodeField = (
  subTab: CodeSubTab,
  previousField: FieldConfig['key'],
): FieldConfig['key'] =>
  subTab === 'jss' || subTab === 'jsx' ? subTab : previousField;
