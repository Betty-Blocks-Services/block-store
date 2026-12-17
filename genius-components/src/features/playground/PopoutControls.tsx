import { useMemo, type ReactElement } from 'react';

import { parseJsonObject } from '@/lib/json/parseJson';
import { parseScalar, stringifyScalar } from '@/lib/json/scalarCodec';
import { groupOptions, parseOptions } from '@/lib/options/parseOptions';
import { Collapsible } from '@/ui';
import type { EnvMode } from '@/stores/playgroundStore';
import type { PageVariable, Widget } from '@/shared';
import { EnvModeSwitch } from './EnvModeSwitch';
import {
  PAGE_VARIABLE_SEED_FORM_CLASSNAME,
  PAGE_VARIABLE_SEED_FORM_TITLE_CLASSNAME,
} from './PageVariableSeedForm';
import {
  PLAYGROUND_CONTROLS_PANEL_CLASSNAME,
  PLAYGROUND_CONTROLS_PANEL_MESSAGE_CLASSNAME,
} from './PlaygroundControlsPanel';
import {
  PLAYGROUND_PANEL_CLASSNAME,
  PLAYGROUND_PANEL_TOOLBAR_CLASSNAME,
} from './PlaygroundPanel';
import { PLAYGROUND_OPTIONS_GROUP_CLASSNAME } from './PlaygroundOptionsGroup';
import {
  CONTROL_FIELD_CLASSNAME,
  CONTROL_GROUP_CLASSNAME,
  CONTROL_LABEL_CLASSNAME,
} from './popoutControlHelpers';
import { PopoutControlField } from './PopoutControlField';

export interface PopoutControlsProps {
  draft: Widget;
  envMode: EnvMode;
  onEnvModeChange: (envMode: EnvMode) => void;
  onPageVariableValueChange: (name: string, value: unknown) => void;
  onTestOptionChange: (name: string, value: unknown) => void;
  pageVariableDefaults: Record<string, unknown>;
  pageVariableValues: Record<string, unknown>;
  testOptions: Record<string, unknown>;
}

export const PopoutControls = ({
  draft,
  envMode,
  onEnvModeChange,
  onPageVariableValueChange,
  onTestOptionChange,
  pageVariableDefaults,
  pageVariableValues,
  testOptions,
}: PopoutControlsProps): ReactElement => {
  const parsed = useMemo(() => parseOptions(draft), [draft]);
  const groups = useMemo(() => (parsed ? groupOptions(parsed) : []), [parsed]);

  const pagevariables = useMemo(
    () => parseJsonObject<PageVariable>(draft.pagevariables),
    [draft],
  );
  const pagevariableEntries = pagevariables
    ? Object.entries(pagevariables)
    : [];

  return (
    <div className={PLAYGROUND_PANEL_CLASSNAME}>
      <div className={PLAYGROUND_PANEL_TOOLBAR_CLASSNAME}>
        <EnvModeSwitch envMode={envMode} onChange={onEnvModeChange} />
      </div>

      {parsed && groups.some((group) => group.options.length > 0) ? (
        <div className={PLAYGROUND_CONTROLS_PANEL_CLASSNAME}>
          {groups.map((group) => (
            <Collapsible
              defaultOpen={group.expanded ?? true}
              key={group.label}
              title={group.label}
            >
              <div className={PLAYGROUND_OPTIONS_GROUP_CLASSNAME}>
                {group.options.map((option) => (
                  <PopoutControlField
                    key={option.name}
                    onChange={(value) => onTestOptionChange(option.name, value)}
                    option={option}
                    value={testOptions[option.name]}
                  />
                ))}
              </div>
            </Collapsible>
          ))}
        </div>
      ) : (
        <p className={PLAYGROUND_CONTROLS_PANEL_MESSAGE_CLASSNAME}>
          This component has no options to control.
        </p>
      )}

      {pagevariableEntries.length > 0 && (
        <div className={PAGE_VARIABLE_SEED_FORM_CLASSNAME}>
          <h4 className={PAGE_VARIABLE_SEED_FORM_TITLE_CLASSNAME}>
            Page variable seed
          </h4>
          {pagevariableEntries.map(([key, pageVariable]) => {
            const value =
              pageVariableValues[key] ??
              pageVariableDefaults[key] ??
              pageVariable.default;

            return (
              <label className={CONTROL_GROUP_CLASSNAME} key={key}>
                <span className={CONTROL_LABEL_CLASSNAME}>
                  {pageVariable.name || key}
                </span>
                <input
                  className={CONTROL_FIELD_CLASSNAME}
                  onChange={(event) =>
                    onPageVariableValueChange(
                      key,
                      parseScalar(event.target.value),
                    )
                  }
                  value={stringifyScalar(value)}
                />
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};
