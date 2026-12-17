import { describe, expect, test } from 'bun:test';

import type { InteractionTab } from '@/stores/interactionEditorUiStore';
import {
  DEFAULT_INTERACTION_TAB,
  interactionTabToSlug,
  parseInteractionTabSlug,
} from '../interactionTabSlug';

describe('interactionTabToSlug', () => {
  test('maps every tab to its own slug', () => {
    expect(interactionTabToSlug('details')).toBe('details');
    expect(interactionTabToSlug('function')).toBe('function');
    expect(interactionTabToSlug('options')).toBe('options');
    expect(interactionTabToSlug('arguments')).toBe('arguments');
  });
});

describe('parseInteractionTabSlug', () => {
  test('parses each known slug back to its tab', () => {
    expect(parseInteractionTabSlug('details')).toBe('details');
    expect(parseInteractionTabSlug('function')).toBe('function');
    expect(parseInteractionTabSlug('options')).toBe('options');
    expect(parseInteractionTabSlug('arguments')).toBe('arguments');
  });

  test('returns null for an unrecognized slug', () => {
    expect(parseInteractionTabSlug('not-a-real-tab')).toBeNull();
  });

  test('returns null for the retired changes tab slug', () => {
    expect(parseInteractionTabSlug('changes')).toBeNull();
  });

  test('round-trips every tab through both directions', () => {
    const tabs: InteractionTab[] = [
      'details',
      'function',
      'options',
      'arguments',
    ];

    tabs.forEach((tab) => {
      expect(parseInteractionTabSlug(interactionTabToSlug(tab))).toBe(tab);
    });
  });

  test('the default tab constant is "details"', () => {
    expect(DEFAULT_INTERACTION_TAB).toBe('details');
  });
});
