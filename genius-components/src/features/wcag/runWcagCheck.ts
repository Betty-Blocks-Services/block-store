import type { AxeResults } from 'axe-core';

import { WCAG_TAGS } from './wcagResultModel';

export type AxeRunner = (target: Element) => Promise<AxeResults>;

export const runAxe: AxeRunner = async (target) => {
  const { default: axe } = await import('axe-core');

  return axe.run(target, { runOnly: { type: 'tag', values: WCAG_TAGS } });
};
