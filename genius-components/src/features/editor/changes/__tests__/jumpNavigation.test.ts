import { describe, expect, test } from 'bun:test';

import type { ChangeLocation } from '@/lib/changes';
import { buildJumpSelection } from '../jumpNavigation';

describe('buildJumpSelection', () => {
  test('non-code locations map to the tab with no code sub-tab', () => {
    const location: ChangeLocation = {
      fieldKey: 'displayName',
      tab: 'metadata',
    };

    expect(buildJumpSelection(location)).toEqual({ tab: 'metadata' });
  });

  test('a jss code location resolves the jss sub-tab', () => {
    const location: ChangeLocation = { fieldKey: 'jss', tab: 'code' };

    expect(buildJumpSelection(location)).toEqual({
      codeSubTab: 'jss',
      tab: 'code',
    });
  });

  test('a jsx code location resolves the jsx sub-tab', () => {
    const location: ChangeLocation = { fieldKey: 'jsx', tab: 'code' };

    expect(buildJumpSelection(location)).toEqual({
      codeSubTab: 'jsx',
      tab: 'code',
    });
  });

  test('a dependencies code location resolves the packages sub-tab', () => {
    const location: ChangeLocation = { fieldKey: 'dependencies', tab: 'code' };

    expect(buildJumpSelection(location)).toEqual({
      codeSubTab: 'packages',
      tab: 'code',
    });
  });

  test('an unknown code field falls back to the jss sub-tab', () => {
    const location: ChangeLocation = { fieldKey: 'mystery', tab: 'code' };

    expect(buildJumpSelection(location)).toEqual({
      codeSubTab: 'jss',
      tab: 'code',
    });
  });
});
