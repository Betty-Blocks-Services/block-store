import type { ReactElement } from 'react';

import { usePlaygroundStore } from '@/stores/playgroundStore';
import type { WidgetParam } from '@/shared';
import { NavigationControl } from './NavigationControl';
import {
  CONTROL_FIELD_CLASSNAME,
  CONTROL_GROUP_CLASSNAME,
  CONTROL_LABEL_CLASSNAME,
  resolveAuthoredValue,
  resolveControlKind,
  toDisplayString,
  type ControlKind,
} from './popoutControlHelpers';

export interface PlaygroundControlProps {
  option: WidgetParam;
}

export const PlaygroundControl = ({
  option,
}: PlaygroundControlProps): ReactElement => {
  const currentValue = usePlaygroundStore(
    (state) => state.testOptions[option.name],
  );
  const setTestOption = usePlaygroundStore((state) => state.setTestOption);

  const kind = resolveControlKind(option);
  const label = option.label || option.name;
  const activeValue = currentValue ?? resolveAuthoredValue(option);

  const fields: Record<ControlKind, ReactElement> = {
    boolean: (
      <input
        checked={Boolean(activeValue)}
        className={`w-fit ${CONTROL_FIELD_CLASSNAME}`}
        onChange={(event) => setTestOption(option.name, event.target.checked)}
        type="checkbox"
      />
    ),
    navigation: (
      <NavigationControl
        onChange={(next) => setTestOption(option.name, next)}
        value={activeValue}
      />
    ),
    number: (
      <input
        className={CONTROL_FIELD_CLASSNAME}
        onChange={(event) => {
          const raw = event.target.value;

          if (raw === '') {
            setTestOption(option.name, '');
            return;
          }

          const parsed = Number(raw);
          setTestOption(option.name, Number.isNaN(parsed) ? raw : parsed);
        }}
        type="number"
        value={
          typeof activeValue === 'number' || typeof activeValue === 'string'
            ? activeValue
            : ''
        }
      />
    ),
    select: (
      <select
        className={CONTROL_FIELD_CLASSNAME}
        onChange={(event) => setTestOption(option.name, event.target.value)}
        value={typeof activeValue === 'string' ? activeValue : ''}
      >
        <option value="">—</option>
        {(option.values ?? []).map((value, index) => (
          <option key={`${value}-${index}`} value={value}>
            {option.labels?.[index] ?? value}
          </option>
        ))}
      </select>
    ),
    text: (
      <input
        className={CONTROL_FIELD_CLASSNAME}
        onChange={(event) => setTestOption(option.name, event.target.value)}
        type="text"
        value={toDisplayString(activeValue)}
      />
    ),
  };

  return (
    <label className={CONTROL_GROUP_CLASSNAME} title={option.description}>
      <span className={CONTROL_LABEL_CLASSNAME}>{label}</span>
      {fields[kind]}
    </label>
  );
};
