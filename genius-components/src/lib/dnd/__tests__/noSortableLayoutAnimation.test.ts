import { describe, expect, test } from 'bun:test';
import type { AnimateLayoutChanges } from '@dnd-kit/sortable';

import { noSortableLayoutAnimation } from '../noSortableLayoutAnimation';

const buildArgs = (): Parameters<AnimateLayoutChanges>[0] => ({
  active: null,
  containerId: 'container',
  isDragging: true,
  isSorting: true,
  id: 'item',
  index: 1,
  items: ['a', 'item', 'b'],
  previousItems: ['item', 'a', 'b'],
  previousContainerId: 'container',
  newIndex: 0,
  transition: null,
  wasDragging: true,
});

describe('noSortableLayoutAnimation', () => {
  test('always returns false to disable the sortable settle transition', () => {
    expect(noSortableLayoutAnimation(buildArgs())).toBe(false);
  });
});
