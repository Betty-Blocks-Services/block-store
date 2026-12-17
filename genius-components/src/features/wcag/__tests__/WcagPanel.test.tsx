import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { AxeResults, Result } from 'axe-core';
import type { ComponentType } from 'react';

import type { PreviewProps } from '@/lib/render';
import type { Widget } from '@/shared';
import { WcagPanel, type WcagPanelProps } from '../WcagPanel';

const buildRule = (overrides: Partial<Result> = {}): Result => ({
  description: 'Buttons must have discernible text',
  help: 'Help',
  helpUrl: 'https://example.test/button-name',
  id: 'button-name',
  impact: 'critical',
  nodes: [
    {
      all: [],
      any: [],
      failureSummary: 'Fix any of the following:\n  Element has no text',
      html: '<button></button>',
      none: [],
      target: ['button'],
    },
  ],
  tags: ['wcag2a', 'wcag412'],
  ...overrides,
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
  example: '<Button />',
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

const StubPreview = (({ example }: PreviewProps) => (
  <div className="we-example">{example}</div>
)) as ComponentType<PreviewProps>;

const EmptyPreview = (() => null) as ComponentType<PreviewProps>;

const renderPanel = (overrides: Partial<WcagPanelProps> = {}): void => {
  const draft = buildWidget();

  render(
    <WcagPanel
      isVisible
      pageVariableDefaults={{}}
      PreviewComponent={StubPreview}
      previewDraft={draft}
      previewWidgets={[draft]}
      {...overrides}
    />,
  );
};

afterEach(cleanup);

describe('WcagPanel', () => {
  test('shows the idle hint before a check has run', () => {
    renderPanel();

    expect(
      screen.getByText(/Run the check to analyse the rendered component/),
    ).toBeTruthy();
  });

  test('runs axe against the rendered example and lists the rules', async () => {
    const targets: Element[] = [];

    renderPanel({
      runner: (element) => {
        targets.push(element);

        return Promise.resolve(
          buildResults({
            passes: [
              buildRule({
                description: 'Elements must have sufficient contrast',
                id: 'color-contrast',
              }),
            ],
            violations: [buildRule()],
          }),
        );
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Run check' }));

    expect(
      await screen.findByText('Buttons must have discernible text'),
    ).toBeTruthy();
    expect(
      screen.getByText('Elements must have sufficient contrast'),
    ).toBeTruthy();
    expect(screen.getByText('1 violation')).toBeTruthy();
    expect(screen.getByText('1 rule passed')).toBeTruthy();
    expect(targets.map((element) => element.className)).toEqual(['we-example']);
  });

  test('surfaces the stripped failure summary and a help link', async () => {
    renderPanel({
      runner: () =>
        Promise.resolve(buildResults({ violations: [buildRule()] })),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Run check' }));

    expect(await screen.findByText('Element has no text')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Learn more' }).getAttribute('href'),
    ).toBe('https://example.test/button-name');
  });

  test('reports a missing preview instead of running the check', () => {
    renderPanel({
      isVisible: false,
      PreviewComponent: EmptyPreview,
      runner: () => Promise.reject(new Error('should not run')),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Run check' }));

    expect(screen.getByRole('alert').textContent).toContain(
      'has not rendered a component',
    );
  });

  test('surfaces an axe failure as an alert', async () => {
    renderPanel({
      runner: () => Promise.reject(new Error('axe exploded')),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Run check' }));

    expect((await screen.findByRole('alert')).textContent).toBe('axe exploded');
  });

  test('clears results when the selected component changes', async () => {
    const draft = buildWidget();
    const runner = (): Promise<AxeResults> =>
      Promise.resolve(buildResults({ violations: [buildRule()] }));

    const { rerender } = render(
      <WcagPanel
        isVisible
        pageVariableDefaults={{}}
        PreviewComponent={StubPreview}
        previewDraft={draft}
        previewWidgets={[draft]}
        runner={runner}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run check' }));

    expect(
      await screen.findByText('Buttons must have discernible text'),
    ).toBeTruthy();

    const next = buildWidget({ name: 'Text' });

    rerender(
      <WcagPanel
        isVisible
        pageVariableDefaults={{}}
        PreviewComponent={StubPreview}
        previewDraft={next}
        previewWidgets={[next]}
        runner={runner}
      />,
    );

    expect(screen.queryByText('Buttons must have discernible text')).toBeNull();
    expect(
      screen.getByText(/Run the check to analyse the rendered component/),
    ).toBeTruthy();
  });
});
