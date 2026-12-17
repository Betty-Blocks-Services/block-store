import type { ReactElement } from 'react';

import { getWidgetFormatter } from '@/lib/formatter';
import type { Widget } from '@/shared';
import { InlineCodeEditor } from './InlineCodeEditor';

export interface PrefabTabProps {
  draft: Widget;
  isVisible?: boolean;
}

export const PrefabTab = ({
  draft,
  isVisible = true,
}: PrefabTabProps): ReactElement => (
  <div className="box-border flex h-full flex-col px-8 py-7">
    <InlineCodeEditor
      draft={draft}
      fieldKey="prefab"
      formatBeforeSave={getWidgetFormatter('prefab')}
      isVisible={isVisible}
      language="javascript"
      title="Prefab"
    />
  </div>
);
