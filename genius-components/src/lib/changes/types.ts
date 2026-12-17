import type { Widget } from '@/shared';

export type EditorTab =
  | 'metadata'
  | 'code'
  | 'options'
  | 'data'
  | 'prefab'
  | 'example';

export type ChangeKind =
  | 'added'
  | 'removed'
  | 'modified'
  | 'moved'
  | 'reordered';

export interface ChangeLocation {
  fieldKey: string;
  occurrenceIndex?: number;
  subKey?: string;
  tab: EditorTab;
}

export interface ChangeEntry {
  count?: number;
  id: string;
  kind: ChangeKind;
  location: ChangeLocation;
  summary: string;
}

export type RevertTarget =
  | { fieldKey: keyof Widget; kind: 'field' }
  | {
      fieldKey: 'jss' | 'jsx' | 'prefab' | 'example' | 'metadata';
      hunkEndOpIndex: number;
      hunkStartOpIndex: number;
      kind: 'code-hunk';
    }
  | {
      fieldKey: keyof Widget;
      itemKey: string;
      kind: 'array-item';
      occurrenceIndex?: number;
    }
  | {
      fieldKey: keyof Widget;
      itemKey: string;
      kind: 'array-item-property';
      occurrenceIndex?: number;
      propertyKey: string;
    }
  | { fieldKey: keyof Widget; kind: 'record-key'; recordKey: string }
  | {
      fieldKey: keyof Widget;
      kind: 'record-key-property';
      propertyKey: string;
      recordKey: string;
    }
  | {
      fieldKey: 'params';
      itemKey?: string;
      kind: 'reorder-ungrouped';
      occurrenceIndex?: number;
    }
  | {
      fieldKey: 'optionsCategories';
      itemKey?: string;
      kind: 'reorder-categories';
    }
  | {
      fieldKey: 'optionsCategories';
      itemKey: string;
      kind: 'reorder-members';
      memberKey?: string;
      occurrenceIndex?: number;
    };

export interface ChangeHunk {
  delta: { added: number; removed: number };
  hasError?: boolean;
  id: string;
  kind: ChangeKind;
  location: ChangeLocation;
  revealLine?: number;
  revertTarget: RevertTarget;
  snippet: string;
  summary: string;
}

export interface ChangeProperty {
  id: string;
  kind: ChangeKind;
  label: string;
  location: ChangeLocation;
  next?: string;
  previous?: string;
  revertTarget?: RevertTarget;
}

export interface ChangeItem {
  children?: ChangeProperty[];
  hasError?: boolean;
  hasWarning?: boolean;
  id: string;
  kind: ChangeKind;
  label: string;
  location: ChangeLocation;
  next?: string;
  previous?: string;
  revertTarget?: RevertTarget;
}

export interface ChangeGroup {
  aggregateKinds: ChangeKind[];
  codeHunks: ChangeHunk[];
  count: number;
  errorCount: number;
  items: ChangeItem[];
  tab: EditorTab;
  warningCount: number;
}
