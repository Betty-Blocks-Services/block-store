import type { LintMessage, LintRequest } from '../../shared/api';
import type { Interaction } from '../../shared/interaction';
import { omitInteractionIndex } from '../../shared/interactionOrder';
import type { Widget } from '../../shared/widget';
import { normalizeReadonlyInteractions } from '../interactions/normalize';
import {
  normalizeReadonlyWidget,
  type ReadonlyWidgetInput,
} from '../widgets/normalize';

const resolveIsReadonly = (): boolean => {
  const override = import.meta.env.VITE_READONLY;

  if (override === 'true') return true;
  if (override === 'false') return false;

  return !import.meta.env.DEV;
};

export const isReadonly = resolveIsReadonly();

export const listWidgets = async (): Promise<Widget[]> => {
  const readonly = resolveIsReadonly();

  const response = await fetch(
    readonly ? '/component-store.json' : '/api/widgets',
  );

  if (!response.ok) {
    throw new Error(
      `Failed to load widgets: ${response.status} ${response.statusText}`,
    );
  }

  if (readonly) {
    const rawWidgets: ReadonlyWidgetInput[] = await response.json();
    return rawWidgets.map(normalizeReadonlyWidget);
  }

  const widgets: Widget[] = await response.json();
  return widgets;
};

export const createWidget = async (
  name: string,
): Promise<Widget | undefined> => {
  if (resolveIsReadonly()) return undefined;

  const response = await fetch('/api/widgets', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

  if (!response.ok) return undefined;

  return response.json();
};

export const updateWidget = async (
  name: string,
  draft: Widget,
): Promise<Widget | undefined> => {
  if (resolveIsReadonly()) return undefined;

  const response = await fetch(`/api/widgets/${name}`, {
    method: 'PUT',
    body: JSON.stringify(draft),
  });

  if (!response.ok) return undefined;

  return response.json();
};

export const lintWidgetField = async (
  fieldKey: string,
  source: string,
): Promise<LintMessage[]> => {
  if (resolveIsReadonly()) return [];

  try {
    const request: LintRequest = { fieldKey, source };
    const response = await fetch('/api/lint', {
      method: 'POST',
      body: JSON.stringify(request),
    });

    if (!response.ok) return [];

    const { messages } = await response.json();

    return messages;
  } catch {
    return [];
  }
};

export const fetchWidgetsExport = async (): Promise<unknown> => {
  const response = await fetch('/api/widgets.json');

  return response.json();
};

export const fetchPrefabsExport = async (): Promise<unknown> => {
  const [prefabsResponse, templatesResponse] = await Promise.all([
    fetch('/api/prefabs.json'),
    fetch('/api/templates.json'),
  ]);

  const [prefabs, templates] = await Promise.all([
    prefabsResponse.json(),
    templatesResponse.json(),
  ]);

  return { prefabs, templates };
};

export const listInteractions = async (): Promise<Interaction[]> => {
  const readonly = resolveIsReadonly();

  const response = await fetch(
    readonly ? '/interactions.json' : '/api/interactions',
  );

  if (!response.ok) {
    throw new Error(
      `Failed to load interactions: ${response.status} ${response.statusText}`,
    );
  }

  const interactions: Interaction[] = await response.json();

  return readonly ? normalizeReadonlyInteractions(interactions) : interactions;
};

export const createInteraction = async (
  name: string,
): Promise<Interaction | undefined> => {
  if (resolveIsReadonly()) return undefined;

  const response = await fetch('/api/interactions', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

  if (!response.ok) return undefined;

  return response.json();
};

export const updateInteraction = async (
  previousName: string,
  draft: Interaction,
): Promise<boolean> => {
  if (resolveIsReadonly()) return false;

  const response = await fetch(`/api/interactions/${previousName}`, {
    method: 'PUT',
    body: JSON.stringify(draft),
  });

  return response.ok;
};

export const fetchInteractionsExport = async (): Promise<Interaction[]> =>
  (await listInteractions()).map(omitInteractionIndex);
