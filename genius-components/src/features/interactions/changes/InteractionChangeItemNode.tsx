import type { ReactElement } from 'react';

import type {
  InteractionChangeItem,
  InteractionChangeKind,
  InteractionRevertTarget,
} from './types';
import {
  CHANGE_ARROW,
  CHANGE_BEFORE_AFTER,
  CHANGE_KIND_BASE,
  CHANGE_LABEL,
  CHANGE_NODE_CHILDREN,
  CHANGE_REVERT_BUTTON,
  CHANGE_ROW,
  CHANGE_TAG_BASE,
  CHANGE_VALUE_NEW,
  CHANGE_VALUE_OLD,
  changeKindTagClass,
  changeKindTextClass,
} from './interactionChangeNodeStyles';

const KIND_GLYPHS: Record<InteractionChangeKind, string> = {
  added: '+',
  modified: '~',
  reordered: '⇅',
  removed: '−',
};

const KIND_TAGS: Record<InteractionChangeKind, string> = {
  added: 'add',
  modified: 'mod',
  reordered: 'ord',
  removed: 'rem',
};

export interface InteractionChangeItemNodeProps {
  canRevert: boolean;
  item: InteractionChangeItem;
  onRevertItem: (target: InteractionRevertTarget) => void;
}

export const InteractionChangeItemNode = ({
  canRevert,
  item,
  onRevertItem,
}: InteractionChangeItemNodeProps): ReactElement => {
  const hasChildren = (item.children?.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-1">
      <div className={CHANGE_ROW}>
        <span
          className={`${CHANGE_KIND_BASE} ${changeKindTextClass(item.kind)}`}
        >
          {KIND_GLYPHS[item.kind]}
        </span>
        <span className={CHANGE_LABEL}>{item.label}</span>
        {!hasChildren &&
          (item.previous !== undefined || item.next !== undefined) && (
            <span className={CHANGE_BEFORE_AFTER}>
              {item.previous !== undefined && (
                <span className={CHANGE_VALUE_OLD}>{item.previous}</span>
              )}
              {item.previous !== undefined && item.next !== undefined && (
                <span aria-hidden="true" className={CHANGE_ARROW}>
                  →
                </span>
              )}
              {item.next !== undefined && (
                <span className={CHANGE_VALUE_NEW}>{item.next}</span>
              )}
            </span>
          )}
        <span className="flex-1" />
        {!hasChildren && (
          <span
            className={`${CHANGE_TAG_BASE} ${changeKindTagClass(item.kind)}`}
          >
            {KIND_TAGS[item.kind]}
          </span>
        )}
        {canRevert && item.revertTarget && (
          <button
            aria-label={`Revert ${item.label}`}
            className={CHANGE_REVERT_BUTTON}
            onClick={() => {
              if (item.revertTarget) onRevertItem(item.revertTarget);
            }}
            title={`Revert ${item.label}`}
            type="button"
          >
            <span aria-hidden="true">↩</span>
          </button>
        )}
      </div>

      {hasChildren && (
        <div className={CHANGE_NODE_CHILDREN}>
          {item.children?.map((property) => (
            <div className={CHANGE_ROW} key={property.id}>
              <span
                className={`${CHANGE_KIND_BASE} ${changeKindTextClass(property.kind)}`}
              >
                {KIND_GLYPHS[property.kind]}
              </span>
              <span className={CHANGE_LABEL}>{property.label}</span>
              <span className={CHANGE_BEFORE_AFTER}>
                {property.previous !== undefined && (
                  <span className={CHANGE_VALUE_OLD}>{property.previous}</span>
                )}
                {property.previous !== undefined &&
                  property.next !== undefined && (
                    <span aria-hidden="true" className={CHANGE_ARROW}>
                      →
                    </span>
                  )}
                {property.next !== undefined && (
                  <span className={CHANGE_VALUE_NEW}>{property.next}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
