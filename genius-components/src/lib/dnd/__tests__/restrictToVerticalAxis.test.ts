import { describe, expect, test } from 'bun:test';
import type { Modifier } from '@dnd-kit/core';

import { restrictToVerticalAxis } from '../restrictToVerticalAxis';

const buildArgs = (
  transform: Parameters<Modifier>[0]['transform'],
): Parameters<Modifier>[0] => ({
  activatorEvent: null,
  active: null,
  activeNodeRect: null,
  draggingNodeRect: null,
  containerNodeRect: null,
  over: null,
  overlayNodeRect: null,
  scrollableAncestors: [],
  scrollableAncestorRects: [],
  transform,
  windowRect: null,
});

describe('restrictToVerticalAxis', () => {
  test('zeroes the x translation while preserving y, scaleX, scaleY', () => {
    const result = restrictToVerticalAxis(
      buildArgs({ x: 42, y: 17, scaleX: 1.2, scaleY: 0.8 }),
    );

    expect(result).toEqual({ x: 0, y: 17, scaleX: 1.2, scaleY: 0.8 });
  });

  test('zeroes x even when the input x is already 0', () => {
    const result = restrictToVerticalAxis(
      buildArgs({ x: 0, y: -12, scaleX: 1, scaleY: 1 }),
    );

    expect(result).toEqual({ x: 0, y: -12, scaleX: 1, scaleY: 1 });
  });
});
