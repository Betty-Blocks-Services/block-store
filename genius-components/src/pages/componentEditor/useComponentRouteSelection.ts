import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import { useEditorStore } from '@/stores/editorStore';
import { useWidgetStore } from '@/stores/widgetStore';

export const useComponentRouteSelection = (): void => {
  const navigate = useNavigate();
  const { componentName } = useParams<{ componentName?: string }>();

  const hasLoaded = useWidgetStore((state) => state.hasLoaded);
  const widgets = useWidgetStore((state) => state.widgets);
  const selectedName = useEditorStore((state) => state.selectedName);

  useEffect(() => {
    if (!componentName || !hasLoaded) return;

    const widgetExists = widgets.some(
      (widget) => widget.name === componentName,
    );

    if (!widgetExists) {
      void navigate('/component-editor', { replace: true });
      return;
    }

    if (selectedName !== componentName) {
      useEditorStore.getState().select(componentName);
    }
  }, [componentName, hasLoaded, navigate, selectedName, widgets]);
};
