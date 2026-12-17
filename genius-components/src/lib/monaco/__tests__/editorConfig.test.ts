import { describe, expect, mock, test, type Mock } from 'bun:test';
import type { Monaco } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

import {
  applyValidationMarkers,
  type MonacoValidationError,
} from '../editorConfig';

type SetModelMarkers = Monaco['editor']['setModelMarkers'];

interface FakeMonaco {
  editor: {
    setModelMarkers: SetModelMarkers;
  };
  MarkerSeverity: {
    Error: Monaco['MarkerSeverity']['Error'];
  };
}

const isMonaco = (candidate: FakeMonaco): candidate is FakeMonaco & Monaco =>
  typeof candidate.editor.setModelMarkers === 'function';

const isTextModel = (
  candidate: Record<string, never>,
): candidate is Record<string, never> & editor.ITextModel =>
  typeof candidate === 'object' && candidate !== null;

const createFakeMonaco = (): {
  fakeMonaco: FakeMonaco;
  setModelMarkers: Mock<SetModelMarkers>;
} => {
  const setModelMarkers = mock<SetModelMarkers>(() => {});
  const fakeMonaco: FakeMonaco = {
    editor: { setModelMarkers },
    MarkerSeverity: { Error: 8 },
  };

  return { fakeMonaco, setModelMarkers };
};

describe('applyValidationMarkers', () => {
  test('does nothing when the model is null', () => {
    const { fakeMonaco, setModelMarkers } = createFakeMonaco();

    if (!isMonaco(fakeMonaco)) throw new Error('unreachable');

    applyValidationMarkers(fakeMonaco, null, []);

    expect(setModelMarkers).not.toHaveBeenCalled();
  });

  test('maps errors to markers, defaulting missing line/column to 1', () => {
    const { fakeMonaco, setModelMarkers } = createFakeMonaco();
    const fakeModel = {};
    const errors: MonacoValidationError[] = [
      { column: 3, line: 5, message: 'explicit position error' },
      { message: 'defaulted position error' },
    ];

    if (!isMonaco(fakeMonaco)) throw new Error('unreachable');
    if (!isTextModel(fakeModel)) throw new Error('unreachable');

    applyValidationMarkers(fakeMonaco, fakeModel, errors);

    expect(setModelMarkers).toHaveBeenCalledTimes(1);

    const [model, owner, markers] = setModelMarkers.mock.calls[0];

    expect(model).toBe(fakeModel);
    expect(owner).toBe('widget-validation');
    expect(markers).toEqual([
      {
        endColumn: 4,
        endLineNumber: 5,
        message: 'explicit position error',
        severity: fakeMonaco.MarkerSeverity.Error,
        startColumn: 3,
        startLineNumber: 5,
      },
      {
        endColumn: 2,
        endLineNumber: 1,
        message: 'defaulted position error',
        severity: fakeMonaco.MarkerSeverity.Error,
        startColumn: 1,
        startLineNumber: 1,
      },
    ]);
  });
});
