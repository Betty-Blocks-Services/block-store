import type { ReactElement } from 'react';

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

export interface PopoutControlFieldProps {
  onChange: (value: unknown) => void;
  option: WidgetParam;
  value: unknown;
}

export const PopoutControlField = ({
  onChange,
  option,
  value,
}: PopoutControlFieldProps): ReactElement => {
  const kind = resolveControlKind(option);
  const label = option.label || option.name;
  const activeValue = value ?? resolveAuthoredValue(option);

  const fields: Record<ControlKind, ReactElement> = {
    boolean: (
      <input
        checked={Boolean(activeValue)}
        className={`w-fit ${CONTROL_FIELD_CLASSNAME}`}
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
    ),
    navigation: <NavigationControl onChange={onChange} value={activeValue} />,
    number: (
      <input
        className={CONTROL_FIELD_CLASSNAME}
        onChange={(event) => {
          const raw = event.target.value;

          if (raw === '') {
            onChange('');
            return;
          }

          const parsed = Number(raw);
          onChange(Number.isNaN(parsed) ? raw : parsed);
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
        onChange={(event) => onChange(event.target.value)}
        value={typeof activeValue === 'string' ? activeValue : ''}
      >
        <option value="">—</option>
        {(option.values ?? []).map((optionValue, index) => (
          <option key={`${optionValue}-${index}`} value={optionValue}>
            {option.labels?.[index] ?? optionValue}
          </option>
        ))}
      </select>
    ),
    text: (
      <input
        className={CONTROL_FIELD_CLASSNAME}
        onChange={(event) => onChange(event.target.value)}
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
