import type { ReactElement } from 'react';

import { getWidgetFormatter } from '@/lib/formatter';
import type { Widget } from '@/shared';
import { InlineCodeEditor } from './InlineCodeEditor';

export interface ExampleTabProps {
  draft: Widget;
  isVisible?: boolean;
}

export const ExampleTab = ({
  draft,
  isVisible = true,
}: ExampleTabProps): ReactElement => (
  <div className="box-border flex h-full flex-col px-8 py-7">
    <InlineCodeEditor
      draft={draft}
      fieldKey="example"
      formatBeforeSave={getWidgetFormatter('example')}
      isVisible={isVisible}
      language="javascript"
      title="Example"
    />
  </div>
);
