import type { ReactElement } from 'react';

import {
  CONTROL_FIELD_CLASSNAME,
  CONTROL_GROUP_CLASSNAME,
  CONTROL_LABEL_CLASSNAME,
} from './popoutControlHelpers';

export interface NavigationControlProps {
  onChange: (value: unknown) => void;
  value: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toDisplayString = (value: unknown): string =>
  typeof value === 'string' ? value : '';

export const NavigationControl = ({
  onChange,
  value,
}: NavigationControlProps): ReactElement => {
  const navigationValue = isRecord(value) ? value : {};
  const linkType = toDisplayString(navigationValue.linkType) || 'NONE';
  const pageId = toDisplayString(navigationValue.pageId);
  const url = toDisplayString(navigationValue.url);
  const isOpenInNewTab =
    navigationValue.openInNewTab === true ||
    navigationValue.openInNewTab === 'true';

  return (
    <div className="flex flex-col gap-4">
      <div className={CONTROL_GROUP_CLASSNAME}>
        <span className={CONTROL_LABEL_CLASSNAME}>linkType</span>
        <select
          className={CONTROL_FIELD_CLASSNAME}
          onChange={(event) =>
            onChange({ ...navigationValue, linkType: event.target.value })
          }
          value={linkType}
        >
          <option value="NONE">None</option>
          <option value="INTERNAL">Internal page</option>
          <option value="EXTERNAL">External page</option>
        </select>
      </div>

      {linkType === 'INTERNAL' && (
        <div className={CONTROL_GROUP_CLASSNAME}>
          <span className={CONTROL_LABEL_CLASSNAME}>page</span>
          <input
            className={CONTROL_FIELD_CLASSNAME}
            onChange={(event) =>
              onChange({ ...navigationValue, pageId: event.target.value })
            }
            placeholder="Select internal page..."
            type="text"
            value={pageId}
          />
        </div>
      )}

      {linkType === 'EXTERNAL' && (
        <div className={CONTROL_GROUP_CLASSNAME}>
          <span className={CONTROL_LABEL_CLASSNAME}>URL</span>
          <input
            className={CONTROL_FIELD_CLASSNAME}
            onChange={(event) =>
              onChange({ ...navigationValue, url: event.target.value })
            }
            placeholder="https://..."
            type="text"
            value={url}
          />
        </div>
      )}

      {linkType !== 'NONE' && (
        <div className={CONTROL_GROUP_CLASSNAME}>
          <span className={CONTROL_LABEL_CLASSNAME}>openIn</span>
          <select
            className={CONTROL_FIELD_CLASSNAME}
            onChange={(event) =>
              onChange({
                ...navigationValue,
                openInNewTab: event.target.value === 'true',
              })
            }
            value={isOpenInNewTab ? 'true' : 'false'}
          >
            <option value="false">Current tab</option>
            <option value="true">New tab</option>
          </select>
        </div>
      )}
    </div>
  );
};
