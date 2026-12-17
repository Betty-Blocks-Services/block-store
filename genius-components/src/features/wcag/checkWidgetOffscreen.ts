import type { AxeResults } from 'axe-core';
import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { Preview } from '@/lib/render';
import type { Widget } from '@/shared';
import { pollFor, sleep } from './pollFor';
import { runAxe } from './runWcagCheck';
import { PREVIEW_TARGET_SELECTOR } from './wcagResultModel';

export type WidgetChecker = (
  widget: Widget,
  widgets: Widget[],
) => Promise<AxeResults>;

const OFFSCREEN_STYLE =
  'position:fixed;top:-10000px;left:-10000px;width:1200px;pointer-events:none;';

const POLL_INTERVAL_MS = 50;

const RENDER_TIMEOUT_MS = 5000;

const SETTLE_MS = 100;

export const checkWidgetOffscreen: WidgetChecker = async (widget, widgets) => {
  const host = document.createElement('div');
  host.setAttribute('style', OFFSCREEN_STYLE);
  document.body.appendChild(host);

  let root: Root | null = null;

  try {
    root = createRoot(host);
    root.render(
      createElement(Preview, {
        example: widget.example ?? '',
        mode: 'dev',
        widgetName: widget.name,
        widgets,
      }),
    );

    const target = await pollFor<Element>({
      intervalMs: POLL_INTERVAL_MS,
      now: () => Date.now(),
      onTimeout: () =>
        new Error(`${widget.name} did not render within the timeout.`),
      probe: () => host.querySelector(PREVIEW_TARGET_SELECTOR),
      sleep,
      timeoutMs: RENDER_TIMEOUT_MS,
    });

    await sleep(SETTLE_MS);

    return await runAxe(target);
  } finally {
    root?.unmount();
    host.remove();
  }
};
