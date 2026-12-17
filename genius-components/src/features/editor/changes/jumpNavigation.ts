import type { ChangeLocation } from '@/lib/changes';
import type { TabSelection } from '@/lib/routing/tabSlug';
import { CODE_SUB_TAB_BY_FIELD_KEY } from '../codeTabLogic';

export const buildJumpSelection = (location: ChangeLocation): TabSelection =>
  location.tab === 'code'
    ? {
        codeSubTab: CODE_SUB_TAB_BY_FIELD_KEY[location.fieldKey] ?? 'jss',
        tab: 'code',
      }
    : { tab: location.tab };
