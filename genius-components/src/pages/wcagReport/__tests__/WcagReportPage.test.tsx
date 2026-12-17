import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { AxeResults, Result } from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { useWidgetStore } from '@/stores/widgetStore';
import type { Widget } from '@/shared';
import { WcagReportPage } from '../WcagReportPage';

const buildRule = (overrides: Partial<Result> = {}): Result => ({
  description: 'Buttons must have discernible text',
  help: 'Help',
  helpUrl: 'https://example.test/button-name',
  id: 'button-name',
  nodes: [],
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

const WIDGETS = [
  buildWidget({ category: 'Content', example: '<Button />', name: 'Button' }),
  buildWidget({ category: 'Content', name: 'Text' }),
];

const renderPage = (check: () => Promise<AxeResults>): void => {
  const router = createMemoryRouter(
    [
      {
        element: (
          <WcagReportPage
            check={check}
            now={() => new Date('2026-09-04T10:00:00.000Z')}
          />
        ),
        path: '/wcag-report',
      },
      { element: <div>editor</div>, path: '/component-editor' },
    ],
    { initialEntries: ['/wcag-report'] },
  );

  render(<RouterProvider router={router} />);
};

const originalWidgetState = useWidgetStore.getState();

beforeEach(() => {
  useWidgetStore.setState({
    ...originalWidgetState,
    load: () => Promise.resolve(),
    widgets: WIDGETS,
  });
});

afterEach(() => {
  cleanup();
  useWidgetStore.setState(originalWidgetState, true);
});

describe('WcagReportPage', () => {
  test('lists every component with a pending status before a sweep', () => {
    renderPage(() => Promise.resolve(buildResults()));

    expect(screen.getByText('Button')).toBeTruthy();
    expect(screen.getByText('Text')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Run all checks (1)' }),
    ).toBeTruthy();
  });

  test('sweeps every component and summarises the outcome', async () => {
    renderPage(() =>
      Promise.resolve(buildResults({ violations: [buildRule()] })),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run all checks (1)' }));

    expect(
      await screen.findByText(
        '1 checked · 1 with violations · 0 to review · 0 passed',
      ),
    ).toBeTruthy();
    expect(screen.getByText('No example')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Print / Export PDF' }),
    ).toBeTruthy();
  });

  test('expands a checked component to reveal its rules', async () => {
    renderPage(() =>
      Promise.resolve(buildResults({ violations: [buildRule()] })),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run all checks (1)' }));

    const toggle = await screen.findByRole('button', { name: /Button/ });

    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Buttons must have discernible text')).toBeTruthy();

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  test('renders a print-only generated-on line', () => {
    renderPage(() => Promise.resolve(buildResults()));

    expect(screen.getByText(/Generated 4 September 2026/)).toBeTruthy();
  });

  test('links back to the component editor', () => {
    renderPage(() => Promise.resolve(buildResults()));

    expect(
      screen.getByRole('link', { name: '← Editor' }).getAttribute('href'),
    ).toBe('/component-editor');
  });
});
