import { beforeEach, describe, expect, mock, test } from 'bun:test';

import type { Interaction } from '@/shared';

import { expectConsoleError } from '../../../scripts/test-preload';
import { createInteractionStore } from '../interactionStore';

const createInteraction = mock<
  (name: string) => Promise<Interaction | undefined>
>(() => Promise.resolve(undefined));
const listInteractions = mock<() => Promise<Interaction[]>>(() =>
  Promise.resolve([]),
);
const updateInteraction = mock<
  (name: string, draft: Interaction) => Promise<boolean>
>(() => Promise.resolve(false));

const useInteractionStore = createInteractionStore({
  createInteraction,
  listInteractions,
  updateInteraction,
});

const buildInteraction = (
  overrides: Partial<Interaction> = {},
): Interaction => ({
  arguments: [],
  description: 'Runs an action',
  function: '() => {}',
  label: 'Run Action',
  name: 'runAction',
  options: [],
  type: 'NATIVE',
  version: '1.0',
  ...overrides,
});

beforeEach(() => {
  createInteraction.mockClear();
  listInteractions.mockClear();
  updateInteraction.mockClear();

  createInteraction.mockImplementation(() => Promise.resolve(undefined));
  listInteractions.mockImplementation(() => Promise.resolve([]));
  updateInteraction.mockImplementation(() => Promise.resolve(false));

  useInteractionStore.setState({
    hasLoaded: false,
    interactions: [],
    isLoading: false,
  });
});

describe('useInteractionStore load', () => {
  test('sets isLoading while the request is in flight and populates interactions on success', async () => {
    const interactions = [
      buildInteraction({ name: 'runAction' }),
      buildInteraction({ name: 'redirect' }),
    ];
    let resolveList: (value: Interaction[]) => void = () => {};
    listInteractions.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveList = resolve;
        }),
    );

    const loadPromise = useInteractionStore.getState().load();

    expect(useInteractionStore.getState().isLoading).toBe(true);
    expect(useInteractionStore.getState().hasLoaded).toBe(false);

    resolveList(interactions);
    await loadPromise;

    expect(useInteractionStore.getState().isLoading).toBe(false);
    expect(useInteractionStore.getState().hasLoaded).toBe(true);
    expect(useInteractionStore.getState().interactions).toEqual(interactions);
  });

  test('settles isLoading to false and hasLoaded to true, leaving interactions empty, when the list call rejects', async () => {
    expectConsoleError('Failed to load interactions');

    listInteractions.mockImplementation(() =>
      Promise.reject(new Error('network error')),
    );

    await useInteractionStore.getState().load();

    expect(useInteractionStore.getState().isLoading).toBe(false);
    expect(useInteractionStore.getState().hasLoaded).toBe(true);
    expect(useInteractionStore.getState().interactions).toEqual([]);
  });
});

describe('useInteractionStore create', () => {
  test('appends the created interaction to state and returns it on success', async () => {
    const created = buildInteraction({ name: 'newInteraction' });
    createInteraction.mockImplementation(() => Promise.resolve(created));
    useInteractionStore.setState({
      interactions: [buildInteraction({ name: 'existing' })],
    });

    const result = await useInteractionStore
      .getState()
      .create('newInteraction');

    expect(result).toEqual(created);
    expect(
      useInteractionStore
        .getState()
        .interactions.map((interaction: Interaction) => interaction.name),
    ).toEqual(['existing', 'newInteraction']);
  });

  test('is a no-op on the interactions array when readonly/create returns undefined', async () => {
    createInteraction.mockImplementation(() => Promise.resolve(undefined));
    const existing = [buildInteraction({ name: 'existing' })];
    useInteractionStore.setState({ interactions: existing });

    const result = await useInteractionStore
      .getState()
      .create('newInteraction');

    expect(result).toBeUndefined();
    expect(useInteractionStore.getState().interactions).toEqual(existing);
  });
});

describe('useInteractionStore update', () => {
  test('rebases the matching interaction in state to the saved draft on success', async () => {
    updateInteraction.mockImplementation(() => Promise.resolve(true));
    const original = buildInteraction({
      description: 'old',
      name: 'runAction',
    });
    useInteractionStore.setState({ interactions: [original] });
    const draft = buildInteraction({
      description: 'new',
      name: 'runAction',
    });

    const result = await useInteractionStore
      .getState()
      .update('runAction', draft);

    expect(result).toBe(true);
    expect(useInteractionStore.getState().interactions).toEqual([draft]);
    expect(useInteractionStore.getState().interactions[0]).not.toBe(draft);
  });

  test('leaves state untouched when the update call fails', async () => {
    updateInteraction.mockImplementation(() => Promise.resolve(false));
    const original = buildInteraction({
      description: 'old',
      name: 'runAction',
    });
    useInteractionStore.setState({ interactions: [original] });
    const draft = buildInteraction({
      description: 'new',
      name: 'runAction',
    });

    const result = await useInteractionStore
      .getState()
      .update('runAction', draft);

    expect(result).toBe(false);
    expect(useInteractionStore.getState().interactions).toEqual([original]);
  });

  test('only rebases the interaction matching the given name', async () => {
    updateInteraction.mockImplementation(() => Promise.resolve(true));
    const runAction = buildInteraction({ name: 'runAction' });
    const redirect = buildInteraction({ name: 'redirect' });
    useInteractionStore.setState({ interactions: [runAction, redirect] });
    const draft = buildInteraction({
      description: 'updated',
      name: 'runAction',
    });

    await useInteractionStore.getState().update('runAction', draft);

    expect(useInteractionStore.getState().interactions).toEqual([
      draft,
      redirect,
    ]);
  });
});
