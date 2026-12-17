import { describe, expect, test } from 'bun:test';

import type { FocusRequest } from '@/stores/editorUiStore';
import type { Widget } from '@/shared';
import {
  BANNER_CLASSES,
  buildFrameClassName,
  byAscendingLine,
  chooseCommittedValue,
  classForSeverity,
  DRAFT_WRITE_DEBOUNCE_MS,
  FRAME_BORDER_CLASSES,
  requestsDiffView,
  resolveInitialFieldView,
  resolveRevealLine,
  resolveWorstSeverity,
  SEVERITY_ICON,
  toFieldMessages,
  type FieldMessage,
} from '../inlineCodeEditorLogic';

const makeWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: '',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div></div>',
  metadata: '{}',
  name: 'Test',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

const makeFocusRequest = (
  overrides: Partial<FocusRequest> = {},
): FocusRequest => ({
  fieldKey: 'jsx',
  tab: 'code',
  ...overrides,
});

describe('DRAFT_WRITE_DEBOUNCE_MS', () => {
  test('is a positive debounce interval', () => {
    expect(DRAFT_WRITE_DEBOUNCE_MS).toBe(300);
  });
});

describe('toFieldMessages', () => {
  test('tags every validation error as an error severity', () => {
    expect(toFieldMessages([{ message: 'bad' }])).toEqual([
      { message: 'bad', severity: 'error' },
    ]);
  });

  test('returns an empty array for no errors', () => {
    expect(toFieldMessages([])).toEqual([]);
  });
});

describe('resolveWorstSeverity', () => {
  test('reports error when any message is an error', () => {
    const messages: FieldMessage[] = [
      { message: 'a', severity: 'warning' },
      { message: 'b', severity: 'error' },
    ];

    expect(resolveWorstSeverity(messages)).toBe('error');
  });

  test('reports warning when no message is an error', () => {
    const messages: FieldMessage[] = [{ message: 'a', severity: 'warning' }];

    expect(resolveWorstSeverity(messages)).toBe('warning');
  });

  test('reports undefined when there are no messages', () => {
    expect(resolveWorstSeverity([])).toBeUndefined();
  });
});

describe('byAscendingLine', () => {
  test('sorts ascending by line number', () => {
    const a: FieldMessage = { line: 5, message: 'a', severity: 'error' };
    const b: FieldMessage = { line: 2, message: 'b', severity: 'error' };

    expect(byAscendingLine(a, b)).toBeGreaterThan(0);
    expect(byAscendingLine(b, a)).toBeLessThan(0);
  });

  test('treats an undefined line on the left as after a defined line', () => {
    const a: FieldMessage = { message: 'a', severity: 'error' };
    const b: FieldMessage = { line: 2, message: 'b', severity: 'error' };

    expect(byAscendingLine(a, b)).toBe(1);
  });

  test('treats an undefined line on the right as before a defined line', () => {
    const a: FieldMessage = { line: 2, message: 'a', severity: 'error' };
    const b: FieldMessage = { message: 'b', severity: 'error' };

    expect(byAscendingLine(a, b)).toBe(-1);
  });

  test('treats two undefined lines as equal', () => {
    const a: FieldMessage = { message: 'a', severity: 'error' };
    const b: FieldMessage = { message: 'b', severity: 'error' };

    expect(byAscendingLine(a, b)).toBe(0);
  });
});

describe('requestsDiffView', () => {
  test('is false when there is no focus request', () => {
    expect(requestsDiffView(null, 'jsx')).toBe(false);
  });

  test('is false when openDiff is not set', () => {
    expect(requestsDiffView(makeFocusRequest(), 'jsx')).toBe(false);
  });

  test('is false when the field key does not match', () => {
    expect(
      requestsDiffView(
        makeFocusRequest({ fieldKey: 'jss', openDiff: true }),
        'jsx',
      ),
    ).toBe(false);
  });

  test('is true when openDiff is set for the matching field', () => {
    expect(requestsDiffView(makeFocusRequest({ openDiff: true }), 'jsx')).toBe(
      true,
    );
  });
});

describe('resolveRevealLine', () => {
  test('is undefined when there is no focus request', () => {
    expect(resolveRevealLine(null, 'jsx')).toBeUndefined();
  });

  test('is undefined when the field key does not match', () => {
    expect(
      resolveRevealLine(
        makeFocusRequest({ fieldKey: 'jss', revealLine: 4 }),
        'jsx',
      ),
    ).toBeUndefined();
  });

  test('returns the reveal line for the matching field', () => {
    expect(resolveRevealLine(makeFocusRequest({ revealLine: 4 }), 'jsx')).toBe(
      4,
    );
  });
});

describe('chooseCommittedValue', () => {
  test('prefers the live value when the prop value still matches the last commit', () => {
    expect(
      chooseCommittedValue({
        lastCommittedValue: 'a',
        liveValue: 'b',
        value: 'a',
      }),
    ).toBe('b');
  });

  test('falls back to the prop value when no live value is available', () => {
    expect(
      chooseCommittedValue({
        lastCommittedValue: 'a',
        liveValue: undefined,
        value: 'a',
      }),
    ).toBe('a');
  });

  test('uses the prop value when it has moved past the last committed value', () => {
    expect(
      chooseCommittedValue({
        lastCommittedValue: 'a',
        liveValue: 'stale',
        value: 'external-update',
      }),
    ).toBe('external-update');
  });
});

describe('resolveInitialFieldView', () => {
  const draft = makeWidget({ jsx: '<new />' });
  const pristine = makeWidget({ jsx: '<old />' });

  test('is edit when the field is not diffable', () => {
    expect(
      resolveInitialFieldView({
        diffable: false,
        draft,
        fieldKey: 'jsx',
        fieldName: 'jsx',
        focusRequest: makeFocusRequest({ openDiff: true }),
        pristine,
      }),
    ).toBe('edit');
  });

  test('is edit when the focus request does not ask for a diff', () => {
    expect(
      resolveInitialFieldView({
        diffable: true,
        draft,
        fieldKey: 'jsx',
        fieldName: 'jsx',
        focusRequest: null,
        pristine,
      }),
    ).toBe('edit');
  });

  test('is edit when a diff is requested but the field is unchanged', () => {
    expect(
      resolveInitialFieldView({
        diffable: true,
        draft: pristine,
        fieldKey: 'jsx',
        fieldName: 'jsx',
        focusRequest: makeFocusRequest({ openDiff: true }),
        pristine,
      }),
    ).toBe('edit');
  });

  test('is edit when a diff is requested and there is no pristine value yet', () => {
    expect(
      resolveInitialFieldView({
        diffable: true,
        draft,
        fieldKey: 'jsx',
        fieldName: 'jsx',
        focusRequest: makeFocusRequest({ openDiff: true }),
        pristine: null,
      }),
    ).toBe('edit');
  });

  test('is diff when a diff is requested and the field has changed', () => {
    expect(
      resolveInitialFieldView({
        diffable: true,
        draft,
        fieldKey: 'jsx',
        fieldName: 'jsx',
        focusRequest: makeFocusRequest({ openDiff: true }),
        pristine,
      }),
    ).toBe('diff');
  });
});

describe('classForSeverity', () => {
  test('returns the mapped class for a defined severity', () => {
    expect(classForSeverity(FRAME_BORDER_CLASSES, 'error')).toBe(
      'border-danger',
    );
  });

  test('returns the fallback when severity is undefined', () => {
    expect(
      classForSeverity(FRAME_BORDER_CLASSES, undefined, 'border-border'),
    ).toBe('border-border');
  });

  test('defaults the fallback to an empty string', () => {
    expect(classForSeverity(BANNER_CLASSES, undefined)).toBe('');
  });
});

describe('SEVERITY_ICON', () => {
  test('maps each severity to its icon glyph', () => {
    expect(SEVERITY_ICON.error).toBe('✕');
    expect(SEVERITY_ICON.warning).toBe('!');
  });
});

describe('buildFrameClassName', () => {
  test('uses the rounded-md radius outside of fullscreen', () => {
    expect(
      buildFrameClassName({
        activeSeverity: undefined,
        isFocused: false,
        isFullscreen: false,
        variant: 'full',
      }),
    ).toContain('rounded-md');
  });

  test('uses the rounded-none radius in fullscreen', () => {
    expect(
      buildFrameClassName({
        activeSeverity: undefined,
        isFocused: false,
        isFullscreen: true,
        variant: 'full',
      }),
    ).toContain('rounded-none');
  });

  test('defaults the border color when there is no active severity', () => {
    expect(
      buildFrameClassName({
        activeSeverity: undefined,
        isFocused: false,
        isFullscreen: false,
        variant: 'full',
      }),
    ).toContain('border-border');
  });

  test('colors the border for the active severity', () => {
    expect(
      buildFrameClassName({
        activeSeverity: 'warning',
        isFocused: false,
        isFullscreen: false,
        variant: 'full',
      }),
    ).toContain('border-warning-solid');
  });

  test('fixes the frame to the viewport in fullscreen', () => {
    expect(
      buildFrameClassName({
        activeSeverity: undefined,
        isFocused: false,
        isFullscreen: true,
        variant: 'full',
      }),
    ).toContain('fixed inset-0 z-[1000] h-screen w-screen');
  });

  test('gives an embedded variant a fixed height outside of fullscreen', () => {
    expect(
      buildFrameClassName({
        activeSeverity: undefined,
        isFocused: false,
        isFullscreen: false,
        variant: 'embedded',
      }),
    ).toContain('h-[280px] flex-none');
  });

  test('gives a full variant no extra size class outside of fullscreen', () => {
    const className = buildFrameClassName({
      activeSeverity: undefined,
      isFocused: false,
      isFullscreen: false,
      variant: 'full',
    });

    expect(className).not.toContain('h-[280px]');
    expect(className).not.toContain('undefined');
  });

  test('adds a focus ring when focused', () => {
    expect(
      buildFrameClassName({
        activeSeverity: undefined,
        isFocused: true,
        isFullscreen: false,
        variant: 'full',
      }),
    ).toContain(
      'focus-highlight outline outline-2 outline-accent outline-offset-2',
    );
  });

  test('omits the focus ring when not focused', () => {
    expect(
      buildFrameClassName({
        activeSeverity: undefined,
        isFocused: false,
        isFullscreen: false,
        variant: 'full',
      }),
    ).not.toContain('focus-highlight');
  });
});
