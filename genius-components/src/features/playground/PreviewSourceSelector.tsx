import type { ReactElement } from 'react';

import type { PreviewSource } from '@/stores/editorUiStore';
import type { WidgetType } from '@/shared';
import { SegmentedControl } from '@/ui';

const SOURCES: PreviewSource[] = ['widget', 'example', 'prefab'];

const PRIMARY_LABEL: Record<WidgetType, string> = {
  component: 'Component',
  widget: 'Widget',
};

export interface PreviewSourceSelectorProps {
  onSelect: (source: PreviewSource) => void;
  source: PreviewSource;
  widgetType: WidgetType;
}

export const PreviewSourceSelector = ({
  onSelect,
  source,
  widgetType,
}: PreviewSourceSelectorProps): ReactElement => {
  const sourceLabel: Record<PreviewSource, string> = {
    example: 'Example',
    prefab: 'Prefab',
    widget: PRIMARY_LABEL[widgetType],
  };

  const options = SOURCES.map((candidate) => ({
    label: sourceLabel[candidate],
    value: candidate,
  }));

  return (
    <SegmentedControl
      aria-label="Preview source"
      fullWidth
      onChange={onSelect}
      options={options}
      value={source}
    />
  );
};
