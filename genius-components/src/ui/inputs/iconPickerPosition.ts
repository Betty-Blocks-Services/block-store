export interface GridPosition {
  left: number;
  top: number;
}

export interface Viewport {
  height: number;
  width: number;
}

const VIEWPORT_MARGIN = 8;
const GRID_GAP = 4;

export const computeGridPosition = (
  triggerRect: DOMRect,
  gridElement: HTMLElement | null,
  viewport: Viewport,
): GridPosition => {
  const gridWidth = gridElement?.offsetWidth ?? triggerRect.width;
  const gridHeight = gridElement?.offsetHeight ?? 0;

  const left = Math.min(
    Math.max(triggerRect.left, VIEWPORT_MARGIN),
    Math.max(viewport.width - gridWidth - VIEWPORT_MARGIN, VIEWPORT_MARGIN),
  );

  const spaceBelow = viewport.height - triggerRect.bottom;
  const fitsBelow =
    spaceBelow - GRID_GAP >= gridHeight || spaceBelow >= triggerRect.top;
  const top = fitsBelow
    ? triggerRect.bottom + GRID_GAP
    : Math.max(triggerRect.top - gridHeight - GRID_GAP, VIEWPORT_MARGIN);

  return { left, top };
};
