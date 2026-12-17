import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { AxeResults, Result } from 'axe-core';
import type { ReactElement } from 'react';

import type { Widget } from '@/shared';
import type { WidgetChecker } from '../checkWidgetOffscreen';
import { useWcagSweep } from '../useWcagSweep';
import { sweepEntry, sweepTotalsLabel } from '../wcagSweepModel';

const buildRule = (): Result => ({
  description: 'Rule description',
  help: 'Help',
  helpUrl: 'https://example.test/rule',
  id: 'rule-id',
  nodes: [],
  tags: ['wcag2a'],
});

const buildResults = (overrides: Partial<AxeResults> = {}): AxeResults => ({
  inapplicable: [],
  incomplete: [],
  passes: [],
  testEngine: { name: 'axe-core', version: '4.12.0' },
  testEnvironment: { userAgent: 'test', windowHeight: 768, windowWidth: 1024 },
  testRunner: { name: 'axe' },
  timestamp: '2026-01-01T00:00:00.000Z',
  toolOptions: {},
  url: 'http://localhost/',
  violations: [],
  ...overrides,
});

const buildWidget = (overrides: Partial<Widget> = {}): Widget => ({
  category: 'General',
  dependencies: '[]',
  description: '',
  jss: '{}',
  jsx: '<div />',
  metadata: '{}',
  name: 'Button',
  optionsCategories: '[]',
  pagevariables: '{}',
  params: '[]',
  triggers: '[]',
  type: 'component',
  ...overrides,
});

interface HarnessProps {
  check: WidgetChecker;
  widgets: Widget[];
}

const Harness = ({ check, widgets }: HarnessProps): ReactElement => {
  const { checkable, isRunning, progress, resolved, run, state, totals } =
    useWcagSweep({ check, widgets });

  return (
    <div>
      <button onClick={run} type="button">
        Run
      </button>
      <p data-testid="meta">
        {checkable}/{resolved}/{progress}/{isRunning ? 'running' : 'idle'}
      </p>
      <p data-testid="totals">{sweepTotalsLabel(totals)}</p>
      <ul>
        {widgets.map((widget) => (
          <li data-testid={`status-${widget.name}`} key={widget.name}>
            {sweepEntry(state, widget.name).status}
          </li>
        ))}
      </ul>
    </div>
  );
};

afterEach(cleanup);

describe('useWcagSweep', () => {
  test('starts with every widget pending', () => {
    render(
      <Harness
        check={() => Promise.resolve(buildResults())}
        widgets={[buildWidget({ example: '<Button />' })]}
      />,
    );

    expect(screen.getByTestId('status-Button').textContent).toBe('pending');
    expect(screen.getByTestId('meta').textContent).toBe('1/0/0/idle');
  });

  test('checks every widget with an example and skips the rest', async () => {
    const checked: string[] = [];

    render(
      <Harness
        check={(widget) => {
          checked.push(widget.name);

          return Promise.resolve(buildResults({ violations: [buildRule()] }));
        }}
        widgets={[
          buildWidget({ example: '<Button />', name: 'Button' }),
          buildWidget({ name: 'Text' }),
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run' }));

    await screen.findByText(
      '1 checked · 1 with violations · 0 to review · 0 passed',
    );

    expect(checked).toEqual(['Button']);
    expect(screen.getByTestId('status-Button').textContent).toBe('done');
    expect(screen.getByTestId('status-Text').textContent).toBe('skipped');
    expect(screen.getByTestId('meta').textContent).toBe('1/2/100/idle');
  });

  test('records a failing widget as an error and carries on', async () => {
    render(
      <Harness
        check={(widget) =>
          widget.name === 'Button'
            ? Promise.reject(new Error('render failed'))
            : Promise.resolve(buildResults())
        }
        widgets={[
          buildWidget({ example: '<Button />', name: 'Button' }),
          buildWidget({ example: '<Text />', name: 'Text' }),
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run' }));

    await screen.findByText(
      '1 checked · 0 with violations · 0 to review · 1 passed',
    );

    expect(screen.getByTestId('status-Button').textContent).toBe('error');
    expect(screen.getByTestId('status-Text').textContent).toBe('done');
  });

  test('re-runs every widget on a second sweep', async () => {
    const checked: string[] = [];

    render(
      <Harness
        check={(widget) => {
          checked.push(widget.name);

          return Promise.resolve(buildResults());
        }}
        widgets={[buildWidget({ example: '<Button />' })]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    await screen.findByText(
      '1 checked · 0 with violations · 0 to review · 1 passed',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run' }));
    await screen.findByText(
      '1 checked · 0 with violations · 0 to review · 1 passed',
    );

    expect(checked).toEqual(['Button', 'Button']);
  });
});
