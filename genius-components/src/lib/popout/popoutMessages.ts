import type { PreviewSource } from '@/stores/editorUiStore';
import type { EnvMode } from '@/stores/playgroundStore';
import type { Theme } from '@/stores/uiStore';
import type { Widget } from '@/shared';

export const POPOUT_CHANNEL_PREFIX = 'we-playground-popout';

export const POPOUT_CHANNEL_QUERY_PARAM = 'channel';

export const buildPopoutChannelName = (hostId: string): string =>
  `${POPOUT_CHANNEL_PREFIX}-${hostId}`;

export interface PopoutPreviewState {
  envMode: EnvMode;
  pageVariableDefaults: Record<string, unknown>;
  pageVariableValues: Record<string, unknown>;
  previewDraft: Widget | null;
  previewSource: PreviewSource;
  previewWidgets: Widget[];
  testOptions: Record<string, unknown>;
  theme: Theme;
}

export type PopoutHostMessage = { payload: PopoutPreviewState; type: 'state' };

export type PopoutClientMessage =
  | { type: 'ready' }
  | { envMode: EnvMode; type: 'set-env-mode' }
  | { name: string; type: 'set-page-variable-value'; value: unknown }
  | { name: string; type: 'set-test-option'; value: unknown }
  | { source: PreviewSource; type: 'set-preview-source' };
