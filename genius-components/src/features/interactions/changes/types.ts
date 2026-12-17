import type { InteractionRevertTarget } from '@/stores/interactionRevert';

export type { InteractionRevertTarget };

export type InteractionChangeKind =
  | 'added'
  | 'removed'
  | 'modified'
  | 'reordered';

export type InteractionChangeGroupId =
  | 'details'
  | 'function'
  | 'options'
  | 'arguments';

export interface InteractionChangeProperty {
  id: string;
  kind: InteractionChangeKind;
  label: string;
  next?: string;
  previous?: string;
}

export interface InteractionChangeItem {
  children?: InteractionChangeProperty[];
  id: string;
  kind: InteractionChangeKind;
  label: string;
  next?: string;
  previous?: string;
  revertTarget?: InteractionRevertTarget;
}

export interface InteractionChangeHunkDelta {
  added: number;
  removed: number;
}

export interface InteractionChangeHunk {
  delta: InteractionChangeHunkDelta;
  id: string;
  modified: string;
  original: string;
  summary: string;
}

export interface InteractionChangeGroup {
  codeHunk?: InteractionChangeHunk;
  count: number;
  groupId: InteractionChangeGroupId;
  items: InteractionChangeItem[];
  label: string;
}

export interface InteractionChangeTree {
  count: number;
  groups: InteractionChangeGroup[];
}
