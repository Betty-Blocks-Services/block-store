import { create, type StoreApi, type UseBoundStore } from 'zustand';

import { createWidget, listWidgets, updateWidget } from '@/lib/api';
import type { Widget } from '@/shared';

interface WidgetState {
  create: (name: string) => Promise<Widget | undefined>;
  hasLoaded: boolean;
  isLoading: boolean;
  load: () => Promise<void>;
  update: (name: string, draft: Widget) => Promise<Widget | null>;
  widgets: Widget[];
}

export interface WidgetApi {
  createWidget: typeof createWidget;
  listWidgets: typeof listWidgets;
  updateWidget: typeof updateWidget;
}

const DEFAULT_WIDGET_API: WidgetApi = {
  createWidget,
  listWidgets,
  updateWidget,
};

export const createWidgetStore = (
  api: WidgetApi = DEFAULT_WIDGET_API,
): UseBoundStore<StoreApi<WidgetState>> =>
  create<WidgetState>((set) => ({
    hasLoaded: false,
    isLoading: false,
    widgets: [],

    load: async () => {
      set({ isLoading: true });

      try {
        const widgets = await api.listWidgets();

        set({ hasLoaded: true, isLoading: false, widgets });
      } catch (error) {
        console.error('Failed to load widgets', error);
        set({ hasLoaded: true, isLoading: false });
      }
    },

    create: async (name) => {
      const widget = await api.createWidget(name);

      if (widget) {
        set((state) => ({ widgets: [...state.widgets, widget] }));
      }

      return widget;
    },

    update: async (name, draft) => {
      const updated = await api.updateWidget(name, draft);

      if (!updated) return null;

      set((state) => ({
        widgets: state.widgets.map((widget) =>
          widget.name === name ? updated : widget,
        ),
      }));

      return updated;
    },
  }));

export const useWidgetStore = createWidgetStore();
