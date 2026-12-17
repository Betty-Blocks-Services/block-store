import { describe, expect, test } from 'bun:test';

import {
  buildInteractionFunctionFrameClassName,
  resolveInteractionFunctionView,
} from '../interactionFunctionEditorLogic';

describe('buildInteractionFunctionFrameClassName', () => {
  test('uses a rounded, flexible frame when not fullscreen', () => {
    const className = buildInteractionFunctionFrameClassName({
      isFullscreen: false,
    });

    expect(className).toContain('rounded-md');
    expect(className).toContain('min-h-[280px]');
    expect(className).not.toContain('fixed');
  });

  test('uses a squared, fixed full-viewport frame when fullscreen', () => {
    const className = buildInteractionFunctionFrameClassName({
      isFullscreen: true,
    });

    expect(className).toContain('rounded-none');
    expect(className).toContain('fixed inset-0');
    expect(className).not.toContain('min-h-[280px]');
  });
});

describe('resolveInteractionFunctionView', () => {
  test('falls back to edit when on diff view and the value is no longer changed', () => {
    expect(resolveInteractionFunctionView('diff', false)).toBe('edit');
  });

  test('stays on diff view when the value is still changed', () => {
    expect(resolveInteractionFunctionView('diff', true)).toBe('diff');
  });

  test('stays on edit view regardless of the changed flag', () => {
    expect(resolveInteractionFunctionView('edit', true)).toBe('edit');
    expect(resolveInteractionFunctionView('edit', false)).toBe('edit');
  });
});
