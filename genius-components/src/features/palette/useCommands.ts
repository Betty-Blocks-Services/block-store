import { useMemo } from 'react';
import { useNavigate, type NavigateFunction } from 'react-router';

import { navigateToTab } from '@/features/editor';
import { selectWidget } from '@/features/library';
import { isReadonly } from '@/lib/api';
import type { EditorTab } from '@/lib/changes';
import { useEditorStore } from '@/stores/editorStore';
import {
  useEditorUiStore,
  type CodeSubTab,
  type RightPaneView,
} from '@/stores/editorUiStore';
import { useUiStore } from '@/stores/uiStore';
import { useWidgetStore } from '@/stores/widgetStore';
import type { Widget } from '@/shared';
import type { Command } from './commandRegistry';

const NAVIGATION_TABS: { keyword: string; label: string; tab: EditorTab }[] = [
  { keyword: 'metadata', label: 'Metadata', tab: 'metadata' },
  { keyword: 'code', label: 'Code', tab: 'code' },
  { keyword: 'options', label: 'Options', tab: 'options' },
  { keyword: 'data', label: 'Data', tab: 'data' },
  { keyword: 'prefab', label: 'Prefab', tab: 'prefab' },
  { keyword: 'example', label: 'Example', tab: 'example' },
];

const NAVIGATION_VIEWS: {
  keyword: string;
  label: string;
  view: RightPaneView;
}[] = [
  { keyword: 'playground', label: 'Playground', view: 'playground' },
  { keyword: 'changes', label: 'Changes', view: 'changes' },
  { keyword: 'wcag', label: 'WCAG', view: 'wcag' },
];

const buildWidgetCommands = (
  widgets: Widget[],
  navigate: NavigateFunction,
): Command[] =>
  widgets.map((widget) => ({
    id: `widget:${widget.name}`,
    keywords: [widget.name, widget.displayName ?? '', widget.type],
    run: () => selectWidget(widget.name, navigate),
    section: 'Components',
    subtitle: `${widget.type} · ${widget.name}`,
    title: widget.displayName ?? widget.name,
  }));

const buildNavigationCommands = ({
  codeSubTab,
  hasDraft,
  navigate,
  setActiveTab,
  setRightPaneView,
}: {
  codeSubTab: CodeSubTab;
  hasDraft: boolean;
  navigate: NavigateFunction;
  setActiveTab: (tab: EditorTab) => void;
  setRightPaneView: (view: RightPaneView) => void;
}): Command[] => [
  ...NAVIGATION_TABS.map(
    ({ keyword, label, tab }): Command => ({
      enabled: hasDraft,
      id: `nav:${tab}`,
      keywords: [keyword],
      run: () => {
        setActiveTab(tab);
        navigateToTab(
          { codeSubTab: tab === 'code' ? codeSubTab : undefined, tab },
          navigate,
        );
      },
      section: 'Actions',
      title: `Go to ${label}`,
    }),
  ),
  ...NAVIGATION_VIEWS.map(
    ({ keyword, label, view }): Command => ({
      enabled: hasDraft,
      id: `nav:${view}`,
      keywords: [keyword],
      run: () => setRightPaneView(view),
      section: 'Actions',
      title: `Go to ${label}`,
    }),
  ),
];

const buildActionCommands = ({
  dirty,
  discard,
  save,
  theme,
  toggleTheme,
}: {
  dirty: boolean;
  discard: () => void;
  save: () => Promise<boolean>;
  theme: string;
  toggleTheme: () => void;
}): Command[] => {
  const actions: Command[] = [
    {
      id: 'action:toggle-theme',
      run: toggleTheme,
      section: 'Actions',
      title: `Toggle theme (switch to ${theme === 'light' ? 'dark' : 'light'})`,
    },
  ];

  if (!dirty) return actions;

  actions.push({
    enabled: !isReadonly,
    id: 'action:save',
    run: () => void save(),
    section: 'Actions',
    title: 'Save',
  });

  actions.push({
    id: 'action:discard',
    run: discard,
    section: 'Actions',
    title: 'Discard',
  });

  return actions;
};

export const useCommands = (): Command[] => {
  const navigate = useNavigate();
  const widgets = useWidgetStore((state) => state.widgets);

  const draft = useEditorStore((state) => state.draft);
  const dirty = useEditorStore((state) => state.dirty);
  const save = useEditorStore((state) => state.save);
  const discard = useEditorStore((state) => state.discard);

  const codeSubTab = useEditorUiStore((state) => state.codeSubTab);
  const setActiveTab = useEditorUiStore((state) => state.setActiveTab);
  const setRightPaneView = useEditorUiStore((state) => state.setRightPaneView);

  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);

  const hasDraft = Boolean(draft);

  return useMemo(
    () => [
      ...buildWidgetCommands(widgets, navigate),
      ...buildNavigationCommands({
        codeSubTab,
        hasDraft,
        navigate,
        setActiveTab,
        setRightPaneView,
      }),
      ...buildActionCommands({ dirty, discard, save, theme, toggleTheme }),
    ],
    [
      codeSubTab,
      dirty,
      discard,
      hasDraft,
      navigate,
      save,
      setActiveTab,
      setRightPaneView,
      theme,
      toggleTheme,
      widgets,
    ],
  );
};
