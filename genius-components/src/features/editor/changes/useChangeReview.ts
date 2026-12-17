import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router';

import { isReadonly } from '@/lib/api';
import {
  annotateChangeTree,
  computeChangeTree,
  type ChangeGroup,
  type ChangeLocation,
  type EditorTab,
  type RevertTarget,
} from '@/lib/changes';
import { useDependencyStatusStore } from '@/stores/dependencyStatusStore';
import { useEditorStore } from '@/stores/editorStore';
import { useEditorUiStore } from '@/stores/editorUiStore';
import { navigateToTab } from '../navigateToTab';
import {
  collectDependencyFailures,
  computeValidationSummary,
  type DependencyFailure,
  type ValidationIssue,
} from './computeValidationSummary';
import { buildJumpSelection } from './jumpNavigation';

export interface ChangeReviewState {
  count: number;
  groups: ChangeGroup[];
  issues: ValidationIssue[];
  onDiscardAll: () => void;
  onJump: (location: ChangeLocation) => void;
  onOpenCodeDiff: (location: ChangeLocation, revealLine?: number) => void;
  onRevertGroup: (tab: EditorTab) => void;
  onRevertTarget: (target: RevertTarget) => void;
  onSaveAll: () => void;
  saveDisabled: boolean;
}

const FOCUS_REQUEST_CLEAR_DELAY_MS = 50;

export const useChangeReview = (): ChangeReviewState => {
  const navigate = useNavigate();

  const draft = useEditorStore((state) => state.draft);
  const pristine = useEditorStore((state) => state.pristine);
  const dirty = useEditorStore((state) => state.dirty);
  const save = useEditorStore((state) => state.save);
  const discard = useEditorStore((state) => state.discard);
  const revertGroup = useEditorStore((state) => state.revertGroup);
  const revertTarget = useEditorStore((state) => state.revertTarget);

  const requestFocus = useEditorUiStore((state) => state.requestFocus);
  const clearFocusRequest = useEditorUiStore(
    (state) => state.clearFocusRequest,
  );

  const dependencyStatuses = useDependencyStatusStore(
    (state) => state.statuses,
  );
  const dependencyFailures = useMemo<DependencyFailure[]>(
    () => collectDependencyFailures(dependencyStatuses),
    [dependencyStatuses],
  );

  const issues = useMemo(
    () => (draft ? computeValidationSummary(draft, dependencyFailures) : []),
    [dependencyFailures, draft],
  );

  const groups = useMemo(() => {
    if (!pristine || !draft) return [];

    return annotateChangeTree(computeChangeTree(pristine, draft), issues);
  }, [draft, issues, pristine]);

  const count = useMemo(
    () => groups.reduce((total, group) => total + group.count, 0),
    [groups],
  );

  const onJump = useCallback(
    (location: ChangeLocation): void => {
      requestFocus(location);
      navigateToTab(buildJumpSelection(location), navigate);
      window.setTimeout(clearFocusRequest, FOCUS_REQUEST_CLEAR_DELAY_MS);
    },
    [clearFocusRequest, navigate, requestFocus],
  );

  const onOpenCodeDiff = useCallback(
    (location: ChangeLocation, revealLine?: number): void => {
      requestFocus({
        fieldKey: location.fieldKey,
        openDiff: true,
        revealLine,
        tab: location.tab,
      });
      navigateToTab(buildJumpSelection(location), navigate);
      window.setTimeout(clearFocusRequest, FOCUS_REQUEST_CLEAR_DELAY_MS);
    },
    [clearFocusRequest, navigate, requestFocus],
  );

  const onSaveAll = useCallback((): void => void save(), [save]);

  const saveDisabled = !dirty || isReadonly;

  return useMemo(
    () => ({
      count,
      groups,
      issues,
      onDiscardAll: discard,
      onJump,
      onOpenCodeDiff,
      onRevertGroup: revertGroup,
      onRevertTarget: revertTarget,
      onSaveAll,
      saveDisabled,
    }),
    [
      count,
      discard,
      groups,
      issues,
      onJump,
      onOpenCodeDiff,
      onSaveAll,
      revertGroup,
      revertTarget,
      saveDisabled,
    ],
  );
};
