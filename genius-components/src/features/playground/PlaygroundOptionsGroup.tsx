import type { ReactElement } from 'react';

import type { OptionGroup } from '@/lib/options/parseOptions';
import { Collapsible } from '@/ui';
import { PlaygroundControl } from './PlaygroundControl';

export const PLAYGROUND_OPTIONS_GROUP_CLASSNAME = 'flex flex-col gap-4';

export interface PlaygroundOptionsGroupProps {
  group: OptionGroup;
}

export const PlaygroundOptionsGroup = ({
  group,
}: PlaygroundOptionsGroupProps): ReactElement => (
  <Collapsible defaultOpen={group.expanded ?? true} title={group.label}>
    <div className={PLAYGROUND_OPTIONS_GROUP_CLASSNAME}>
      {group.options.length === 0 && (
        <p className="m-0 text-base text-text-secondary">
          No options in this category.
        </p>
      )}
      {group.options.map((option) => (
        <PlaygroundControl key={option.name} option={option} />
      ))}
    </div>
  </Collapsible>
);
