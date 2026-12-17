import { useRef, type PointerEvent, type ReactElement } from 'react';

import { useUiStore } from '@/stores/uiStore';

export const PreviewResizeHandle = (): ReactElement => {
  const previewPaneWidth = useUiStore((state) => state.previewPaneWidth);
  const setPreviewPaneWidth = useUiStore((state) => state.setPreviewPaneWidth);

  const dragStartRef = useRef({ startWidth: 0, startX: 0 });

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    dragStartRef.current = {
      startWidth: previewPaneWidth,
      startX: event.clientX,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    document.documentElement.classList.add('is-resizing-preview-pane');
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;

    const { startWidth, startX } = dragStartRef.current;
    setPreviewPaneWidth(startWidth + (startX - event.clientX));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>): void => {
    event.currentTarget.releasePointerCapture(event.pointerId);
    document.documentElement.classList.remove('is-resizing-preview-pane');
  };

  return (
    <div
      aria-label="Resize preview pane"
      aria-orientation="vertical"
      className="flex-[0_0_6px] cursor-col-resize touch-none hover:bg-accent active:bg-accent"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      role="separator"
    />
  );
};
