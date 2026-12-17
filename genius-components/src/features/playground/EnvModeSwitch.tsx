import type { ReactElement } from 'react';

import type { EnvMode } from '@/stores/playgroundStore';
import { SegmentedControl } from '@/ui';

const ENV_MODE_OPTIONS: { label: string; value: EnvMode }[] = [
  { label: 'Design', value: 'dev' },
  { label: 'Runtime', value: 'prod' },
];

export interface EnvModeSwitchProps {
  envMode: EnvMode;
  onChange: (envMode: EnvMode) => void;
}

export const EnvModeSwitch = ({
  envMode,
  onChange,
}: EnvModeSwitchProps): ReactElement => (
  <SegmentedControl
    aria-label="Design or Runtime view"
    onChange={onChange}
    options={ENV_MODE_OPTIONS}
    value={envMode}
  />
);
