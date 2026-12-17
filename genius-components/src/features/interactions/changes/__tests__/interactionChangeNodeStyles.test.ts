import { describe, expect, test } from 'bun:test';

import {
  changeKindDeltaClass,
  changeKindTagClass,
  changeKindTextClass,
} from '../interactionChangeNodeStyles';

describe('changeKindTextClass', () => {
  test('returns a distinct class for each change kind', () => {
    expect(changeKindTextClass('added')).toContain('success');
    expect(changeKindTextClass('modified')).toContain('warning');
    expect(changeKindTextClass('removed')).toContain('danger');
    expect(changeKindTextClass('reordered')).toContain('accent');
  });
});

describe('changeKindTagClass', () => {
  test('returns a distinct class for each change kind', () => {
    expect(changeKindTagClass('added')).toContain('success');
    expect(changeKindTagClass('modified')).toContain('warning');
    expect(changeKindTagClass('removed')).toContain('danger');
    expect(changeKindTagClass('reordered')).toContain('accent');
  });
});

describe('changeKindDeltaClass', () => {
  test('returns a distinct class for each change kind', () => {
    expect(changeKindDeltaClass('added')).toContain('success');
    expect(changeKindDeltaClass('modified')).toContain('warning');
    expect(changeKindDeltaClass('removed')).toContain('danger');
    expect(changeKindDeltaClass('reordered')).toContain('accent');
  });
});
