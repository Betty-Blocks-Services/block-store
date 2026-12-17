import { useEffect, useState, type ReactElement } from 'react';

import { useAutoComplete, type AutoCompleteState } from '@/lib/autocomplete';
import { useWidgetStore } from '@/stores/widgetStore';

export const AutoCompletePlayground = (): ReactElement => {
  const widgets = useWidgetStore((state) => state.widgets);
  const load = useWidgetStore((state) => state.load);
  const autoComplete = useAutoComplete(widgets);

  const [code, setCode] = useState('');
  const [state, setState] = useState('');
  const [completedCode, setCompletedCode] = useState('');
  const [completedState, setCompletedState] = useState('');

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let isCancelled = false;

    (async () => {
      try {
        const parsedState: AutoCompleteState = new Function(
          `return ${state.trim() || '{}'}`,
        )();
        const result = await autoComplete(code, true, parsedState);
        if (isCancelled) return;

        if (typeof result === 'string') {
          setCompletedCode(result);
          setCompletedState('');
          return;
        }

        setCompletedCode(result.completed);
        setCompletedState(JSON.stringify(result.state, null, 2));
      } catch (error) {
        console.error('Failed to evaluate autocomplete state:', error);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [autoComplete, code, state]);

  return (
    <div className="flex h-screen bg-surface text-text">
      <div className="flex flex-1 flex-col p-6">
        <strong>Input</strong>
        <textarea
          autoFocus
          className="mt-6 flex-1 border border-border bg-surface p-6 text-text [font-family:monospace]"
          onChange={(event) => setCode(event.target.value)}
          value={code}
        />
        <strong className="mt-6">State</strong>
        <textarea
          className="mt-6 flex-1 border border-border bg-surface p-6 text-text [font-family:monospace]"
          onChange={(event) => setState(event.target.value)}
          value={state}
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <strong>Output</strong>
        <textarea
          className="mt-6 flex-1 border border-border bg-surface p-6 text-text [font-family:monospace]"
          readOnly
          value={completedCode}
        />
        <strong className="mt-6">State</strong>
        <textarea
          className="mt-6 flex-1 border border-border bg-surface p-6 text-text [font-family:monospace]"
          readOnly
          value={completedState}
        />
      </div>
    </div>
  );
};
