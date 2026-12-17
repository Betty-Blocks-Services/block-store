import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useEditorUiStore } from '@/stores/editorUiStore';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import {
  buildPopoutChannelName,
  POPOUT_CHANNEL_QUERY_PARAM,
  type PopoutClientMessage,
  type PopoutHostMessage,
  type PopoutPreviewState,
} from '@/lib/popout';

const FALLBACK_POPOUT_PATH = '/popout-playground';
const FALLBACK_POPOUT_FEATURES = 'width=420,height=820';
const CLOSE_POLL_INTERVAL_MS = 500;
const POST_STATE_DEBOUNCE_MS = 100;

export interface UseFallbackPopoutWindowResult {
  closeFallbackWindow: () => void;
  openFallbackWindow: () => boolean;
}

export const useFallbackPopoutWindow = (
  state: PopoutPreviewState,
  onClosed: () => void,
): UseFallbackPopoutWindowResult => {
  const popoutWindowRef = useRef<Window | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const closePollRef = useRef<number | undefined>(undefined);
  const postStateTimeoutRef = useRef<number | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [hostId] = useState(() => crypto.randomUUID());
  const channelName = useMemo(() => buildPopoutChannelName(hostId), [hostId]);

  const setEnvMode = usePlaygroundStore(
    (playgroundState) => playgroundState.setEnvMode,
  );
  const setPageVariableValue = usePlaygroundStore(
    (playgroundState) => playgroundState.setPageVariableValue,
  );
  const setTestOption = usePlaygroundStore(
    (playgroundState) => playgroundState.setTestOption,
  );
  const setPreviewSource = useEditorUiStore(
    (editorUiState) => editorUiState.setPreviewSource,
  );

  const postState = useCallback(() => {
    const message: PopoutHostMessage = {
      payload: stateRef.current,
      type: 'state',
    };
    channelRef.current?.postMessage(message);
  }, []);

  const schedulePostState = useCallback(() => {
    window.clearTimeout(postStateTimeoutRef.current);
    postStateTimeoutRef.current = window.setTimeout(
      postState,
      POST_STATE_DEBOUNCE_MS,
    );
  }, [postState]);

  const teardown = useCallback(() => {
    window.clearInterval(closePollRef.current);
    closePollRef.current = undefined;
    window.clearTimeout(postStateTimeoutRef.current);
    postStateTimeoutRef.current = undefined;
    channelRef.current?.close();
    channelRef.current = null;
    popoutWindowRef.current = null;
    onClosed();
  }, [onClosed]);

  const openFallbackWindow = useCallback(() => {
    if (popoutWindowRef.current && !popoutWindowRef.current.closed) {
      popoutWindowRef.current.focus();
      return true;
    }

    const popupUrl = `${FALLBACK_POPOUT_PATH}?${POPOUT_CHANNEL_QUERY_PARAM}=${encodeURIComponent(channelName)}`;
    const popup = window.open(popupUrl, channelName, FALLBACK_POPOUT_FEATURES);

    if (!popup) {
      console.warn('Pop-out window was blocked by the browser.');
      return false;
    }

    const channel = new BroadcastChannel(channelName);

    channel.onmessage = (event: MessageEvent<PopoutClientMessage>) => {
      const message = event.data;

      if (message.type === 'ready') {
        postState();
        return;
      }
      if (message.type === 'set-env-mode') {
        setEnvMode(message.envMode);
        return;
      }
      if (message.type === 'set-page-variable-value') {
        setPageVariableValue(message.name, message.value);
        return;
      }
      if (message.type === 'set-preview-source') {
        setPreviewSource(message.source);
        return;
      }
      setTestOption(message.name, message.value);
    };

    channelRef.current = channel;
    popoutWindowRef.current = popup;

    closePollRef.current = window.setInterval(() => {
      if (popup.closed) teardown();
    }, CLOSE_POLL_INTERVAL_MS);

    postState();
    return true;
  }, [
    channelName,
    postState,
    setEnvMode,
    setPageVariableValue,
    setPreviewSource,
    setTestOption,
    teardown,
  ]);

  const closeFallbackWindow = useCallback(() => {
    popoutWindowRef.current?.close();
  }, []);

  useEffect(() => {
    schedulePostState();
  }, [schedulePostState, state]);

  useEffect(
    () => () => {
      window.clearInterval(closePollRef.current);
      window.clearTimeout(postStateTimeoutRef.current);
      channelRef.current?.close();
      channelRef.current = null;

      const popoutWindow = popoutWindowRef.current;
      popoutWindowRef.current = null;

      if (popoutWindow && !popoutWindow.closed) {
        popoutWindow.close();
        onClosed();
      }
    },
    [onClosed],
  );

  return { closeFallbackWindow, openFallbackWindow };
};
