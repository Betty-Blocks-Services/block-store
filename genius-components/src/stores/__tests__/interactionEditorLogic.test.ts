import { describe, expect, test } from 'bun:test';

import type { Interaction } from '@/shared';

import { isDeepEqual, isInteractionDirty } from '../interactionEditorLogic';

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [{ option: 'pageAction', type: 'mutationFunction' }],
  description: 'Runs an action',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [
    {
      info: 'The page action',
      label: 'Page action',
      meta: { type: 'PageAction', validations: { required: true } },
      name: 'pageAction',
    },
  ],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

describe('isDeepEqual', () => {
  test('returns true for primitives that are strictly equal', () => {
    expect(isDeepEqual('a', 'a')).toBe(true);
    expect(isDeepEqual(1, 1)).toBe(true);
    expect(isDeepEqual(null, null)).toBe(true);
  });

  test('returns false for primitives that differ', () => {
    expect(isDeepEqual('a', 'b')).toBe(false);
    expect(isDeepEqual(1, 2)).toBe(false);
  });

  test('returns false when one side is an object and the other is not', () => {
    expect(isDeepEqual({ a: 1 }, null)).toBe(false);
    expect(isDeepEqual([1], { 0: 1 })).toBe(false);
  });

  test('compares arrays element-by-element and by length', () => {
    expect(isDeepEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(isDeepEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(isDeepEqual([1, 2, 3], [1, 2, 4])).toBe(false);
  });

  test('compares plain objects by key set and value', () => {
    expect(isDeepEqual({ a: 1, b: 2 }, { a: 1, b: 2 })).toBe(true);
    expect(isDeepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(isDeepEqual({ a: 1, b: 2 }, { a: 1, b: 3 })).toBe(false);
  });

  test('recurses into nested structures', () => {
    const a = { options: [{ meta: { type: 'PageAction' } }] };
    const b = { options: [{ meta: { type: 'PageAction' } }] };
    const c = { options: [{ meta: { type: 'Other' } }] };

    expect(isDeepEqual(a, b)).toBe(true);
    expect(isDeepEqual(a, c)).toBe(false);
  });

  test('treats a key explicitly set to undefined as absent', () => {
    expect(isDeepEqual({ source: undefined }, {})).toBe(true);
    expect(isDeepEqual({}, { source: undefined })).toBe(true);
  });

  test('treats a field cleared to undefined as equal to the key being absent', () => {
    const withKey = { label: 'Input', meta: { source: undefined } };
    const keyAbsent = { label: 'Input', meta: {} };

    expect(isDeepEqual(withKey, keyAbsent)).toBe(true);
  });

  test('still reports a difference when a defined key is missing entirely', () => {
    expect(isDeepEqual({ source: 'pageAction' }, {})).toBe(false);
    expect(isDeepEqual({}, { source: 'pageAction' })).toBe(false);
  });
});

describe('isInteractionDirty', () => {
  test('returns false when draft is null', () => {
    expect(isInteractionDirty(null, buildInteraction())).toBe(false);
  });

  test('returns false when pristine is null', () => {
    expect(isInteractionDirty(buildInteraction(), null)).toBe(false);
  });

  test('returns false when draft structurally matches pristine', () => {
    expect(isInteractionDirty(buildInteraction(), buildInteraction())).toBe(
      false,
    );
  });

  test('returns true when a top-level field differs', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({ description: 'Changed' });

    expect(isInteractionDirty(draft, pristine)).toBe(true);
  });

  test('returns true when a nested option field differs', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({
      options: [
        {
          ...pristine.options[0],
          meta: { ...pristine.options[0].meta, source: 'pageAction' },
        },
      ],
    });

    expect(isInteractionDirty(draft, pristine)).toBe(true);
  });

  test('returns true when an option gains a configuration.dependsOn entry', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({
      options: [
        {
          ...pristine.options[0],
          configuration: {
            dependsOn: [{ action: 'CLEAR', option: 'pageAction' }],
          },
        },
      ],
    });

    expect(isInteractionDirty(draft, pristine)).toBe(true);
  });

  test('returns true when an option loses its configuration.dependsOn entry', () => {
    const pristine = buildInteraction({
      options: [
        {
          info: 'Input variables',
          label: 'Input Variables',
          configuration: {
            dependsOn: [{ action: 'CLEAR', option: 'pageAction' }],
          },
          meta: { source: 'pageAction', type: 'InputVariableMap' },
          name: 'input',
        },
      ],
    });
    const draft = buildInteraction({
      options: [
        {
          info: 'Input variables',
          label: 'Input Variables',
          meta: { source: 'pageAction', type: 'InputVariableMap' },
          name: 'input',
        },
      ],
    });

    expect(isInteractionDirty(draft, pristine)).toBe(true);
  });

  test('returns true when top-level dependencies are added', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({ dependencies: [{ name: 'history' }] });

    expect(isInteractionDirty(draft, pristine)).toBe(true);
  });

  test('returns true when top-level dependencies are removed', () => {
    const pristine = buildInteraction({ dependencies: [{ name: 'history' }] });
    const draft = buildInteraction({ dependencies: undefined });

    expect(isInteractionDirty(draft, pristine)).toBe(true);
  });

  test('returns true when an arguments-array element changes', () => {
    const pristine = buildInteraction();
    const draft = buildInteraction({
      arguments: [{ option: 'input', type: 'mutationVariables' }],
    });

    expect(isInteractionDirty(draft, pristine)).toBe(true);
  });
});
