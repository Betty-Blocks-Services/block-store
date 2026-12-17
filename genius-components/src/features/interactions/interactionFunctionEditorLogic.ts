export type InteractionFunctionView = 'edit' | 'diff';

interface BuildInteractionFunctionFrameClassNameInput {
  isFullscreen: boolean;
}

export const buildInteractionFunctionFrameClassName = ({
  isFullscreen,
}: BuildInteractionFunctionFrameClassNameInput): string => {
  const frameRadiusClass = isFullscreen ? 'rounded-none' : 'rounded-md';
  const frameSizeClass = isFullscreen
    ? 'fixed inset-0 z-[1000] h-screen w-screen'
    : 'min-h-[280px] flex-1';

  return `flex min-h-0 flex-col overflow-hidden border-2 border-border ${frameRadiusClass} ${frameSizeClass}`;
};

export const resolveInteractionFunctionView = (
  view: InteractionFunctionView,
  changed: boolean,
): InteractionFunctionView => (view === 'diff' && !changed ? 'edit' : view);
