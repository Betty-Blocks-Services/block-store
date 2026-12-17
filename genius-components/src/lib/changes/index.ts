export { computeChangeSet } from './computeChangeSet';
export { annotateChangeTree, computeChangeTree } from './computeChangeTree';
export type { ChangeTreeIssue } from './computeChangeTree';
export { diffKeyedItems } from './keyedDiff';
export type { KeyedDiffResult } from './keyedDiff';
export { diffLines, groupLineHunks, revertLineHunk } from './lineDiff';
export type { LineDiffOp, LineHunk } from './lineDiff';
export { computeLineDelta } from './lineDelta';
export type { LineDelta } from './lineDelta';
export { diffObjectProperties } from './objectDiff';
export type { ObjectPropertyDiff } from './objectDiff';
export { computeRevertedFieldValue } from './revert';
export { TAB_FIELDS } from './tabFields';
export type {
  ChangeEntry,
  ChangeGroup,
  ChangeHunk,
  ChangeItem,
  ChangeKind,
  ChangeLocation,
  ChangeProperty,
  EditorTab,
  RevertTarget,
} from './types';
