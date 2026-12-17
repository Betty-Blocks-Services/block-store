import type { ReactElement } from 'react';

import type {
  ChangeKind,
  ChangeLocation,
  ChangeProperty,
  RevertTarget,
} from '@/lib/changes';
import {
  CHANGE_ARROW,
  CHANGE_BEFORE_AFTER,
  CHANGE_KIND_BASE,
  CHANGE_LABEL,
  CHANGE_ROW,
  CHANGE_SPACER,
  CHANGE_VALUE_NEW,
  CHANGE_VALUE_OLD,
  changeActionButtonClass,
  changeKindTextClass,
} from './changeNodeStyles';
import type { ChangeReviewMode } from './mode';
import { handleRowKeyDown } from './rowKeyboard';

const KIND_GLYPHS: Record<ChangeKind, string> = {
  added: '+',
  modified: '~',
  moved: '→',
  removed: '−',
  reordered: '⇅',
};

export interface ChangePropertyNodeProps {
  canRevert?: boolean;
  mode: ChangeReviewMode;
  onJump: (location: ChangeLocation) => void;
  onRevertTarget: (target: RevertTarget) => void;
  property: ChangeProperty;
}

export const ChangePropertyNode = ({
  canRevert = true,
  mode,
  onJump,
  onRevertTarget,
  property,
}: ChangePropertyNodeProps): ReactElement => {
  const jump = (): void => onJump(property.location);

  return (
    <div>
      <div
        className={CHANGE_ROW}
        onClick={jump}
        onKeyDown={handleRowKeyDown(jump)}
        role="button"
        tabIndex={0}
      >
        <span
          className={`${CHANGE_KIND_BASE} ${changeKindTextClass(property.kind)}`}
        >
          {KIND_GLYPHS[property.kind]}
        </span>
        <span className={CHANGE_LABEL}>{property.label}</span>
        {(property.previous !== undefined || property.next !== undefined) && (
          <span className={CHANGE_BEFORE_AFTER}>
            {property.previous !== undefined && (
              <span className={CHANGE_VALUE_OLD}>{property.previous}</span>
            )}
            {property.previous !== undefined && property.next !== undefined && (
              <span aria-hidden="true" className={CHANGE_ARROW}>
                →
              </span>
            )}
            {property.next !== undefined && (
              <span className={CHANGE_VALUE_NEW}>{property.next}</span>
            )}
          </span>
        )}
        <span className={CHANGE_SPACER} />
        {mode === 'manual' && canRevert && property.revertTarget && (
          <button
            className={changeActionButtonClass('revert')}
            onClick={(event) => {
              event.stopPropagation();
              if (property.revertTarget) onRevertTarget(property.revertTarget);
            }}
            title="Revert this property"
            type="button"
          >
            ↩
          </button>
        )}
      </div>
    </div>
  );
};
