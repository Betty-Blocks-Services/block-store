import { describe, expect, test } from 'bun:test';

import type {
  DependencyLoadEvent,
  DependencyStatusListener,
} from '@/lib/dependencies';
import { createDependencyStatusStore } from '../dependencyStatusStore';

let capturedListener: DependencyStatusListener | undefined;

const useDependencyStatusStore = createDependencyStatusStore((listener) => {
  capturedListener = listener;
  return () => {
    capturedListener = undefined;
  };
});

const emit = (event: DependencyLoadEvent): void => {
  if (!capturedListener) {
    throw new Error('expected the store to have registered a listener');
  }

  capturedListener(event);
};

describe('useDependencyStatusStore', () => {
  test('starts with an empty statuses map', () => {
    expect(useDependencyStatusStore.getState().statuses).toEqual({});
  });

  test('a loading event sets the status for its package', () => {
    emit({ packageSpec: 'lodash', status: 'loading' });

    expect(useDependencyStatusStore.getState().statuses).toEqual({
      lodash: { message: undefined, status: 'loading' },
    });
  });

  test('a later event for the same package overwrites its entry', () => {
    emit({ packageSpec: 'lodash', status: 'loading' });
    emit({ packageSpec: 'lodash', status: 'loaded' });

    expect(useDependencyStatusStore.getState().statuses.lodash).toEqual({
      message: undefined,
      status: 'loaded',
    });
  });

  test('a failed event carries its message', () => {
    emit({ message: 'network error', packageSpec: 'lodash', status: 'failed' });

    expect(useDependencyStatusStore.getState().statuses.lodash).toEqual({
      message: 'network error',
      status: 'failed',
    });
  });

  test('events for different packages coexist without clobbering each other', () => {
    emit({ packageSpec: 'lodash', status: 'loaded' });
    emit({ packageSpec: 'react-icons', status: 'loading' });

    expect(useDependencyStatusStore.getState().statuses).toEqual({
      lodash: { message: undefined, status: 'loaded' },
      'react-icons': { message: undefined, status: 'loading' },
    });
  });
});
