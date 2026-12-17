import { beforeEach, describe, expect, test } from 'bun:test';

import { useNavigationGuardStore } from '../navigationGuardStore';

beforeEach(() => {
  useNavigationGuardStore.setState({ onCancel: null, pendingAction: null });
});

describe('navigationGuardStore: requestGuardedAction', () => {
  test('runs the action immediately when isDirty is false, leaving no pending state', () => {
    let called = false;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        called = true;
      },
      isDirty: false,
    });

    expect(called).toBe(true);
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
    expect(useNavigationGuardStore.getState().onCancel).toBeNull();
  });

  test('defers the action and records onCancel when isDirty is true', () => {
    let called = false;
    const onCancel = (): void => undefined;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        called = true;
      },
      isDirty: true,
      onCancel,
    });

    expect(called).toBe(false);
    expect(useNavigationGuardStore.getState().pendingAction).toBeInstanceOf(
      Function,
    );
    expect(useNavigationGuardStore.getState().onCancel).toBe(onCancel);
  });

  test('defaults onCancel to null when omitted while isDirty is true', () => {
    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => undefined,
      isDirty: true,
    });

    expect(useNavigationGuardStore.getState().onCancel).toBeNull();
  });
});

describe('navigationGuardStore: resolvePendingAction', () => {
  test('clears pending state without invoking the action itself', () => {
    let called = false;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        called = true;
      },
      isDirty: true,
    });
    useNavigationGuardStore.getState().resolvePendingAction();

    expect(called).toBe(false);
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
    expect(useNavigationGuardStore.getState().onCancel).toBeNull();
  });

  test('the caller must invoke the pending action explicitly before resolving to actually proceed', () => {
    let called = false;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        called = true;
      },
      isDirty: true,
    });
    useNavigationGuardStore.getState().pendingAction?.();
    useNavigationGuardStore.getState().resolvePendingAction();

    expect(called).toBe(true);
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
  });

  test('tolerates resolving when nothing is pending', () => {
    expect(() =>
      useNavigationGuardStore.getState().resolvePendingAction(),
    ).not.toThrow();
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
  });
});

describe('navigationGuardStore: cancelPendingAction', () => {
  test('invokes onCancel and clears pending state without running the guarded action', () => {
    let cancelled = false;
    let called = false;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        called = true;
      },
      isDirty: true,
      onCancel: () => {
        cancelled = true;
      },
    });
    useNavigationGuardStore.getState().cancelPendingAction();

    expect(cancelled).toBe(true);
    expect(called).toBe(false);
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
    expect(useNavigationGuardStore.getState().onCancel).toBeNull();
  });

  test('tolerates cancelling when there is no pending action or onCancel', () => {
    expect(() =>
      useNavigationGuardStore.getState().cancelPendingAction(),
    ).not.toThrow();
    expect(useNavigationGuardStore.getState().pendingAction).toBeNull();
  });
});

describe('navigationGuardStore: re-entrancy (request while pending)', () => {
  test('a second guarded request while one is already pending replaces it, abandoning the first action and its onCancel', () => {
    let firstCalled = false;
    let firstCancelled = false;
    let secondCalled = false;
    let secondCancelled = false;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        firstCalled = true;
      },
      isDirty: true,
      onCancel: () => {
        firstCancelled = true;
      },
    });
    const firstPending = useNavigationGuardStore.getState().pendingAction;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        secondCalled = true;
      },
      isDirty: true,
      onCancel: () => {
        secondCancelled = true;
      },
    });
    const secondPending = useNavigationGuardStore.getState().pendingAction;

    expect(secondPending).not.toBe(firstPending);

    useNavigationGuardStore.getState().cancelPendingAction();

    expect(firstCalled).toBe(false);
    expect(firstCancelled).toBe(false);
    expect(secondCalled).toBe(false);
    expect(secondCancelled).toBe(true);
  });

  test('a clean request while another is pending runs immediately and does not disturb the pending one', () => {
    let pendingCalled = false;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        pendingCalled = true;
      },
      isDirty: true,
    });
    const pendingBefore = useNavigationGuardStore.getState().pendingAction;

    let cleanCalled = false;

    useNavigationGuardStore.getState().requestGuardedAction({
      action: () => {
        cleanCalled = true;
      },
      isDirty: false,
    });

    expect(cleanCalled).toBe(true);
    expect(pendingCalled).toBe(false);
    expect(useNavigationGuardStore.getState().pendingAction).toBe(
      pendingBefore,
    );
  });
});
