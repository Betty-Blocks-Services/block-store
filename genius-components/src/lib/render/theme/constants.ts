import React from 'react';

import { defaultBaseThemeValues } from './defaultBaseThemeValues';
import { getLoadedIcons } from './icons';
import { transformTheme } from './transformTheme';

class Styling {
  constructor() {
    return new Proxy(this, {
      get() {
        return () => 'inherit';
      },
    });
  }
}

type IconComponent = React.ComponentType<{ className?: string }>;

const isIconComponent = (value: unknown): value is IconComponent =>
  typeof value === 'function';

const getIcon = (name: string): IconComponent | undefined => {
  const icons = getLoadedIcons() ?? {};
  const icon = icons[name];
  return isIconComponent(icon) ? icon : undefined;
};

// `B` is the mock of the pretty-betty component library that widgets are
// authored against; `env` is only a placeholder here — `render/Preview.tsx`
// always overrides it with the caller-supplied `RenderMode` before a widget
// actually runs (see `createExample`), so no mutable global mode is needed.
export const B = {
  env: 'dev',
  mediaMinWidth: (...args: unknown[]) => args,
  useLogic: (...args: unknown[]) => args,
  usePublicFile: (...args: unknown[]) => args,
  useText: (...args: unknown[]) => args.filter(Boolean).join(''),
  DynamicContent: ({ text }: { text: string }) => `{{ ${text} }}`,
  Form: 'form',
  Icon: ({ className, name }: { className?: string; name: string }) => {
    const IconComponent = getIcon(name);
    if (!IconComponent) {
      return null;
    }
    return React.createElement(IconComponent, { className });
  },
  Link: 'a',
  defineFunction: (...args: unknown[]) => args,
  triggerEvent: (...args: unknown[]) => args,
  Styling,
};

export const theme = transformTheme(defaultBaseThemeValues);
