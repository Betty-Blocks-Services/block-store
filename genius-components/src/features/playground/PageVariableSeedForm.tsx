import { useMemo, type ReactElement } from 'react';

import { parseJsonObject } from '@/lib/json/parseJson';
import { parseScalar, stringifyScalar } from '@/lib/json/scalarCodec';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import type { PageVariable, Widget } from '@/shared';
import {
  CONTROL_FIELD_CLASSNAME,
  CONTROL_GROUP_CLASSNAME,
  CONTROL_LABEL_CLASSNAME,
} from './popoutControlHelpers';

export const PAGE_VARIABLE_SEED_FORM_CLASSNAME =
  'flex flex-col gap-4 border-t border-border pt-4';

export const PAGE_VARIABLE_SEED_FORM_TITLE_CLASSNAME = 'm-0 text-base';

export interface PageVariableSeedFormProps {
  draft: Widget;
}

export const PageVariableSeedForm = ({
  draft,
}: PageVariableSeedFormProps): ReactElement | null => {
  const pageVariableValues = usePlaygroundStore(
    (state) => state.pageVariableValues,
  );
  const setPageVariableValue = usePlaygroundStore(
    (state) => state.setPageVariableValue,
  );

  const pagevariables = useMemo(
    () => parseJsonObject<PageVariable>(draft.pagevariables),
    [draft],
  );

  const entries = pagevariables ? Object.entries(pagevariables) : [];

  if (entries.length === 0) return null;

  return (
    <div className={PAGE_VARIABLE_SEED_FORM_CLASSNAME}>
      <h4 className={PAGE_VARIABLE_SEED_FORM_TITLE_CLASSNAME}>
        Page variable seed
      </h4>
      <p className="m-0 text-sm leading-[1.5] text-text-secondary">
        Seeds <code>pagevariables.*</code> references in this component&apos;s
        jsx/example for this preview only. The <code>prefab</code> field
        references page variables structurally (as variable ids for
        interactions/display logic, not runtime values), so this seed has no
        effect on the Prefab tab preview.
      </p>
      {entries.map(([key, pageVariable]) => {
        const value = pageVariableValues[key] ?? pageVariable.default;

        return (
          <label className={CONTROL_GROUP_CLASSNAME} key={key}>
            <span className={CONTROL_LABEL_CLASSNAME}>
              {pageVariable.name || key}
            </span>
            <input
              className={CONTROL_FIELD_CLASSNAME}
              onChange={(event) =>
                setPageVariableValue(key, parseScalar(event.target.value))
              }
              value={stringifyScalar(value)}
            />
          </label>
        );
      })}
    </div>
  );
};
