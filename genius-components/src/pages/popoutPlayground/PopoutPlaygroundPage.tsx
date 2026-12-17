import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { Preview } from '@/lib/render';
import type { PreviewSource } from '@/stores/editorUiStore';
import {
  PopoutControls,
  PrefabPageVariablesNote,
  PreviewSourceSelector,
  RenderOnlyNotice,
} from '@/features/playground';
import {
  POPOUT_CHANNEL_PREFIX,
  POPOUT_CHANNEL_QUERY_PARAM,
  type PopoutClientMessage,
  type PopoutHostMessage,
  type PopoutPreviewState,
} from '@/lib/popout';

export const PopoutPlaygroundPage = (): ReactElement => {
  const [state, setState] = useState<PopoutPreviewState | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const [searchParams] = useSearchParams();
  const channelName =
    searchParams.get(POPOUT_CHANNEL_QUERY_PARAM) ?? POPOUT_CHANNEL_PREFIX;

  const [pendingSource, setPendingSource] = useState<PreviewSource | null>(
    null,
  );

  useEffect(() => {
    const channel = new BroadcastChannel(channelName);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent<PopoutHostMessage>) => {
      if (event.data.type === 'state') {
        setState(event.data.payload);
      }
    };

    const readyMessage: PopoutClientMessage = { type: 'ready' };
    channel.postMessage(readyMessage);

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [channelName]);

  useEffect(() => {
    if (!state) return;
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state]);

  useEffect(() => {
    setPendingSource(null);
  }, [state?.previewSource]);

  const postMessage = (message: PopoutClientMessage): void => {
    channelRef.current?.postMessage(message);
  };

  if (!state?.previewDraft) {
    return (
      <div className="flex h-screen items-center justify-center text-base text-text-secondary">
        Waiting for the editor…
      </div>
    );
  }

  const {
    envMode,
    pageVariableDefaults,
    pageVariableValues,
    previewDraft,
    previewSource,
    previewWidgets,
    testOptions,
  } = state;

  const displaySource = pendingSource ?? previewSource;
  const isWidgetSource = displaySource === 'widget';
  const previewCode =
    (displaySource === 'prefab' ? previewDraft.prefab : previewDraft.example) ??
    '';

  return (
    <div className="flex h-screen flex-col bg-surface text-text">
      <div className="flex-none px-5 pt-4">
        <PreviewSourceSelector
          onSelect={(source) => {
            setPendingSource(source);
            postMessage({ source, type: 'set-preview-source' });
          }}
          source={displaySource}
          widgetType={previewDraft.type}
        />
      </div>

      <div className="relative min-h-[240px] flex-auto overflow-auto bg-surface [contain:layout_paint]">
        {previewCode ? (
          <Preview
            example={previewCode}
            mode={isWidgetSource ? envMode : 'dev'}
            pageVariables={
              isWidgetSource
                ? { ...pageVariableDefaults, ...pageVariableValues }
                : undefined
            }
            testOptions={isWidgetSource ? testOptions : undefined}
            widgetName={previewDraft.name}
            widgets={previewWidgets}
          />
        ) : (
          <p className="m-0 p-6 text-base text-text-secondary">
            Nothing to preview yet.
          </p>
        )}
        {displaySource === 'prefab' && <PrefabPageVariablesNote />}
      </div>

      <div className="max-h-[50vh] flex-none overflow-y-auto border-t border-border">
        {isWidgetSource ? (
          <PopoutControls
            draft={previewDraft}
            envMode={envMode}
            onEnvModeChange={(nextEnvMode) =>
              postMessage({ envMode: nextEnvMode, type: 'set-env-mode' })
            }
            onPageVariableValueChange={(name, value) =>
              postMessage({ name, type: 'set-page-variable-value', value })
            }
            onTestOptionChange={(name, value) =>
              postMessage({ name, type: 'set-test-option', value })
            }
            pageVariableDefaults={pageVariableDefaults}
            pageVariableValues={pageVariableValues}
            testOptions={testOptions}
          />
        ) : (
          <RenderOnlyNotice source={displaySource} />
        )}
      </div>
      <button
        className="m-4 flex-none cursor-pointer self-end rounded-sm border border-border bg-surface px-5 py-3 text-base text-text"
        onClick={() => window.close()}
        type="button"
      >
        Close pop-out
      </button>
    </div>
  );
};
