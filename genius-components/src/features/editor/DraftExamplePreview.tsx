import type { ComponentType, ReactElement } from 'react';

import { Preview, type PreviewProps } from '@/lib/render';
import { useWidgetStore } from '@/stores/widgetStore';
import type { Widget } from '@/shared';

export interface DraftExamplePreviewProps {
  code: string;
  draft: Widget;
  PreviewComponent?: ComponentType<PreviewProps>;
}

export const DraftExamplePreview = ({
  code,
  draft,
  PreviewComponent = Preview,
}: DraftExamplePreviewProps): ReactElement => {
  const widgets = useWidgetStore((state) => state.widgets);

  if (!code) {
    return (
      <p className="m-0 rounded-sm border border-dashed border-border p-6 text-base text-text-secondary">
        Nothing to preview yet.
      </p>
    );
  }

  const previewWidgets = widgets.map((widget) =>
    widget.name === draft.name ? draft : widget,
  );

  return (
    <div className="relative overflow-hidden rounded-sm border border-border [contain:layout_paint]">
      <PreviewComponent
        example={code}
        mode="dev"
        widgetName={draft.name}
        widgets={previewWidgets}
      />
    </div>
  );
};
