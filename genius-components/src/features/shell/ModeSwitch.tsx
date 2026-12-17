import type { ReactElement } from 'react';

import { SegmentedControl, type SegmentedControlOption } from '@/ui';
import type { AppMode } from './shellNav';

export interface ModeSwitchProps {
  activeMode: AppMode;
  onSelect: (mode: AppMode) => void;
}

const MODE_OPTIONS: SegmentedControlOption<AppMode>[] = [
  { label: 'Components', value: 'components' },
  { label: 'Interactions', value: 'interactions' },
];

export const ModeSwitch = ({
  activeMode,
  onSelect,
}: ModeSwitchProps): ReactElement => (
  <SegmentedControl
    aria-label="Editor mode"
    onChange={onSelect}
    options={MODE_OPTIONS}
    size="compact"
    tone="accent"
    value={activeMode}
  />
);
