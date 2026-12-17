import { describe, expect, test } from 'bun:test';

import type { FocusRequest } from '@/stores/editorUiStore';
import { matchesFocusRequest } from '../focusMatch';

describe('matchesFocusRequest', () => {
  test('never matches when there is no focus request', () => {
    expect(matchesFocusRequest(null, { fieldKey: 'params' })).toBe(false);
  });

  test('requires the field key to match', () => {
    const request: FocusRequest = { fieldKey: 'params', tab: 'options' };

    expect(matchesFocusRequest(request, { fieldKey: 'triggers' })).toBe(false);
  });

  test('requires the sub key to match', () => {
    const request: FocusRequest = {
      fieldKey: 'params',
      subKey: 'title',
      tab: 'options',
    };

    expect(
      matchesFocusRequest(request, { fieldKey: 'params', subKey: 'subtitle' }),
    ).toBe(false);
  });

  test('matches on field and sub key when neither side carries an occurrence', () => {
    const request: FocusRequest = {
      fieldKey: 'params',
      subKey: 'title',
      tab: 'options',
    };

    expect(
      matchesFocusRequest(request, { fieldKey: 'params', subKey: 'title' }),
    ).toBe(true);
  });

  test('highlights only the clicked occurrence among same-field siblings', () => {
    const request: FocusRequest = {
      fieldKey: 'params',
      occurrenceIndex: 1,
      subKey: '',
      tab: 'options',
    };

    expect(
      matchesFocusRequest(request, {
        fieldKey: 'params',
        occurrenceIndex: 0,
        subKey: '',
      }),
    ).toBe(false);
    expect(
      matchesFocusRequest(request, {
        fieldKey: 'params',
        occurrenceIndex: 1,
        subKey: '',
      }),
    ).toBe(true);
    expect(
      matchesFocusRequest(request, {
        fieldKey: 'params',
        occurrenceIndex: 2,
        subKey: '',
      }),
    ).toBe(false);
  });

  test('stays backward compatible when only the request carries an occurrence', () => {
    const request: FocusRequest = {
      fieldKey: 'params',
      occurrenceIndex: 2,
      subKey: 'title',
      tab: 'options',
    };

    expect(
      matchesFocusRequest(request, { fieldKey: 'params', subKey: 'title' }),
    ).toBe(true);
  });

  test('stays backward compatible when only the target carries an occurrence', () => {
    const request: FocusRequest = {
      fieldKey: 'params',
      subKey: 'title',
      tab: 'options',
    };

    expect(
      matchesFocusRequest(request, {
        fieldKey: 'params',
        occurrenceIndex: 3,
        subKey: 'title',
      }),
    ).toBe(true);
  });
});
