import type { ReactElement } from 'react';

import type { Widget } from '@/shared';
import { PageVariablesEditor } from './PageVariablesEditor';
import { TriggersEditor } from './TriggersEditor';

export interface DataTabProps {
  draft: Widget;
}

export const DataTab = ({ draft }: DataTabProps): ReactElement => (
  <div className="flex flex-col gap-7 px-8 py-7">
    <TriggersEditor draft={draft} />
    <PageVariablesEditor draft={draft} />
  </div>
);
