import { useState, type ReactElement } from 'react';

import type {
  ChangeItem,
  ChangeKind,
  ChangeLocation,
  RevertTarget,
} from '@/lib/changes';
import { ChangePropertyNode } from './ChangePropertyNode';
import {
  CHANGE_ARROW,
  CHANGE_BEFORE_AFTER,
  CHANGE_CHEVRON_SPACE,
  CHANGE_KIND_BASE,
  CHANGE_LABEL,
  CHANGE_LABEL_DETAIL,
  CHANGE_NODE_BADGE,
  CHANGE_NODE_BADGE_ERROR,
  CHANGE_NODE_BADGE_WARNING,
  CHANGE_NODE_CHILDREN,
  CHANGE_ROW,
  CHANGE_SPACER,
  CHANGE_TAG_BASE,
  CHANGE_VALUE_NEW,
  CHANGE_VALUE_OLD,
  changeActionButtonClass,
  changeChevronClass,
  changeKindTagClass,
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

const KIND_TAGS: Record<ChangeKind, string> = {
  added: 'add',
  modified: 'mod',
  moved: 'move',
  removed: 'rem',
  reordered: 'ord',
};

export interface ChangeItemNodeProps {
  item: ChangeItem;
  mode: ChangeReviewMode;
  onJump: (location: ChangeLocation) => void;
  onRevertTarget: (target: RevertTarget) => void;
}

export const ChangeItemNode = ({
  item,
  mode,
  onJump,
  onRevertTarget,
}: ChangeItemNodeProps): ReactElement => {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = (item.children?.length ?? 0) > 0;

  const jump = (): void => onJump(item.location);
  const toggle = (): void => setIsOpen((prev) => !prev);
  const onActivate = hasChildren ? toggle : jump;

  return (
    <div data-open={isOpen || undefined}>
      <div
        className={CHANGE_ROW}
        onClick={onActivate}
        onKeyDown={handleRowKeyDown(onActivate)}
        role="button"
        tabIndex={0}
      >
        {hasChildren ? (
          <span aria-hidden="true" className={changeChevronClass(isOpen)} />
        ) : (
          <span className={CHANGE_CHEVRON_SPACE} />
        )}
        <span
          className={`${CHANGE_KIND_BASE} ${changeKindTextClass(item.kind)}`}
        >
          {KIND_GLYPHS[item.kind]}
        </span>
        <span className={CHANGE_LABEL}>
          {item.label}
          {hasChildren && item.kind === 'reordered' && (
            <em className={CHANGE_LABEL_DETAIL}>
              {item.children?.length} moved
            </em>
          )}
          {hasChildren && item.kind !== 'reordered' && (
            <em className={CHANGE_LABEL_DETAIL}>
              {item.children?.length} propert
              {item.children?.length === 1 ? 'y' : 'ies'}
            </em>
          )}
        </span>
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
        {item.hasError && (
          <span
            className={`${CHANGE_NODE_BADGE} ${CHANGE_NODE_BADGE_ERROR}`}
            title="Has an error"
          >
            ✕
          </span>
        )}
        {item.hasWarning && (
          <span
            className={`${CHANGE_NODE_BADGE} ${CHANGE_NODE_BADGE_WARNING}`}
            title="Has a warning"
          >
            !
          </span>
        )}
        <span className={CHANGE_SPACER} />
        {!hasChildren && (
          <span
            className={`${CHANGE_TAG_BASE} ${changeKindTagClass(item.kind)}`}
          >
            {KIND_TAGS[item.kind]}
          </span>
        )}
        {mode === 'manual' && item.revertTarget && (
          <button
            className={changeActionButtonClass('revert')}
            onClick={(event) => {
              event.stopPropagation();
              if (item.revertTarget) onRevertTarget(item.revertTarget);
            }}
            title={`Revert ${item.label}`}
            type="button"
          >
            ↩
          </button>
        )}
      </div>

      {hasChildren && isOpen && (
        <div className={CHANGE_NODE_CHILDREN}>
          {item.children?.map((property) => (
            <ChangePropertyNode
              canRevert={
                item.kind !== 'reordered' || property.revertTarget !== undefined
              }
              key={property.id}
              mode={mode}
              onJump={onJump}
              onRevertTarget={onRevertTarget}
              property={property}
            />
          ))}
        </div>
      )}
    </div>
  );
};
