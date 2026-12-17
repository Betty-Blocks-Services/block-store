import { describe, expect, test } from 'bun:test';

import type { FocusRequest } from '@/stores/editorUiStore';
import { resolveCodeSubTabForFocus } from '../codeTabLogic';

describe('resolveCodeSubTabForFocus', () => {
  test('returns null when there is no focus request', () => {
    expect(resolveCodeSubTabForFocus(null)).toBeNull();
  });

  test('returns null when the focus request targets a different tab', () => {
    const focusRequest: FocusRequest = { fieldKey: 'jss', tab: 'options' };

    expect(resolveCodeSubTabForFocus(focusRequest)).toBeNull();
  });

  test('resolves jss to the jss sub-tab', () => {
    const focusRequest: FocusRequest = { fieldKey: 'jss', tab: 'code' };

    expect(resolveCodeSubTabForFocus(focusRequest)).toBe('jss');
  });

  test('resolves jsx to the jsx sub-tab', () => {
    const focusRequest: FocusRequest = { fieldKey: 'jsx', tab: 'code' };

    expect(resolveCodeSubTabForFocus(focusRequest)).toBe('jsx');
  });

  test('resolves dependencies to the packages sub-tab', () => {
    const focusRequest: FocusRequest = {
      fieldKey: 'dependencies',
      tab: 'code',
    };

    expect(resolveCodeSubTabForFocus(focusRequest)).toBe('packages');
  });

  test('returns null for an unmapped field key on the code tab', () => {
    const focusRequest: FocusRequest = { fieldKey: 'metadata', tab: 'code' };

    expect(resolveCodeSubTabForFocus(focusRequest)).toBeNull();
  });
});
