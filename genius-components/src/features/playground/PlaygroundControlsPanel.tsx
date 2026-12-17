import { useMemo, type ReactElement } from 'react';

import { groupOptions, parseOptions } from '@/lib/options/parseOptions';
import type { Widget } from '@/shared';
import { PlaygroundOptionsGroup } from './PlaygroundOptionsGroup';

export const PLAYGROUND_CONTROLS_PANEL_CLASSNAME = 'flex flex-col gap-4';

export const PLAYGROUND_CONTROLS_PANEL_MESSAGE_CLASSNAME =
  'm-0 text-base text-text-secondary';

export interface PlaygroundControlsPanelProps {
  draft: Widget;
}

export const PlaygroundControlsPanel = ({
  draft,
}: PlaygroundControlsPanelProps): ReactElement => {
  const parsed = useMemo(() => parseOptions(draft), [draft]);

  if (!parsed) {
    return (
      <p className={PLAYGROUND_CONTROLS_PANEL_MESSAGE_CLASSNAME}>
        Params or Options Categories aren&apos;t valid JSON — fix them in the
        Options tab to see playground controls.
      </p>
    );
  }

  const groups = groupOptions(parsed);

  if (groups.every((group) => group.options.length === 0)) {
    return (
      <p className={PLAYGROUND_CONTROLS_PANEL_MESSAGE_CLASSNAME}>
        This component has no options to control.
      </p>
    );
  }

  return (
    <div className={PLAYGROUND_CONTROLS_PANEL_CLASSNAME}>
      {groups.map((group) => (
        <PlaygroundOptionsGroup group={group} key={group.label} />
      ))}
    </div>
  );
};
