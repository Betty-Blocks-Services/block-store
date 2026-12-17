import { describe, expect, test } from 'bun:test';

import { computeGridPosition } from '../iconPickerPosition';

const buildRect = (overrides: Partial<DOMRect> = {}): DOMRect => {
  const rect = {
    bottom: 100,
    height: 40,
    left: 200,
    right: 260,
    top: 60,
    width: 60,
    x: 200,
    y: 60,
    toJSON: () => ({}),
    ...overrides,
  };
  return rect;
};

const buildGridElement = (width: number, height: number): HTMLElement => {
  const element = document.createElement('div');
  Object.defineProperty(element, 'offsetWidth', { value: width });
  Object.defineProperty(element, 'offsetHeight', { value: height });
  return element;
};

const VIEWPORT = { height: 800, width: 1200 };

describe('computeGridPosition horizontal placement', () => {
  test('aligns the grid to the trigger left edge when there is enough room', () => {
    const position = computeGridPosition(buildRect(), null, VIEWPORT);

    expect(position.left).toBe(200);
  });

  test('clamps to the viewport margin when the trigger is near the left edge', () => {
    const position = computeGridPosition(
      buildRect({ left: -50 }),
      null,
      VIEWPORT,
    );

    expect(position.left).toBe(8);
  });

  test('clamps so the grid does not overflow the right edge', () => {
    const gridElement = buildGridElement(500, 200);
    const position = computeGridPosition(
      buildRect({ left: 1000 }),
      gridElement,
      VIEWPORT,
    );

    expect(position.left).toBe(1200 - 500 - 8);
  });

  test('uses the trigger width as a fallback grid width when no grid element is measured', () => {
    const position = computeGridPosition(
      buildRect({ left: 1190, width: 60 }),
      null,
      VIEWPORT,
    );

    expect(position.left).toBe(1200 - 60 - 8);
  });
});

describe('computeGridPosition vertical placement', () => {
  test('opens below the trigger when there is enough space below', () => {
    const gridElement = buildGridElement(60, 200);
    const position = computeGridPosition(
      buildRect({ bottom: 100 }),
      gridElement,
      VIEWPORT,
    );

    expect(position.top).toBe(104);
  });

  test('falls back to a grid height of 0 when no grid element is measured', () => {
    const position = computeGridPosition(
      buildRect({ bottom: 100 }),
      null,
      VIEWPORT,
    );

    expect(position.top).toBe(104);
  });

  test('flips above the trigger when there is not enough space below and more space above', () => {
    const gridElement = buildGridElement(60, 400);
    const position = computeGridPosition(
      buildRect({ bottom: 780, top: 760 }),
      gridElement,
      VIEWPORT,
    );

    expect(position.top).toBe(760 - 400 - 4);
  });

  test('clamps the flipped position to the viewport margin when the grid is taller than the space above', () => {
    const gridElement = buildGridElement(60, 400);
    const position = computeGridPosition(
      buildRect({ bottom: 790, top: 30 }),
      gridElement,
      VIEWPORT,
    );

    expect(position.top).toBe(8);
  });

  test('stays below even when short on space, provided the space above is not larger', () => {
    const gridElement = buildGridElement(60, 400);
    const position = computeGridPosition(
      buildRect({ bottom: 780, top: 20 }),
      gridElement,
      VIEWPORT,
    );

    expect(position.top).toBe(780 + 4);
  });
});
