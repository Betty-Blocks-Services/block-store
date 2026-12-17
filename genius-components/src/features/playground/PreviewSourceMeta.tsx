import type { ReactElement } from 'react';

import type { PreviewSource } from '@/stores/editorUiStore';

const RENDER_ONLY_TEXT: Record<'example' | 'prefab', string> = {
  example:
    'Render only — the Example is fixed markup, so no prop controls. Prop controls belong to the Widget source.',
  prefab:
    'Render only — Prefab takes fixed markup, so no prop controls. See the best-effort note above.',
};

export interface RenderOnlyNoticeProps {
  source: Exclude<PreviewSource, 'widget'>;
}

export const RenderOnlyNotice = ({
  source,
}: RenderOnlyNoticeProps): ReactElement => (
  <p className="m-0 flex items-center gap-4 rounded-sm border border-dashed border-border px-6 py-5 text-base text-text-secondary">
    {RENDER_ONLY_TEXT[source]}
  </p>
);

export const PrefabPageVariablesNote = (): ReactElement => (
  <p className="m-0 text-sm text-text-secondary">
    Best-effort: prefabs that reference <code>pagevariables.*</code> (as
    dialogs/drawers/snackbars do to control visibility) render as an error here
    since those variables only exist once placed on a real page — this
    doesn&apos;t indicate a problem with the prefab.
  </p>
);
