import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { afterAll, afterEach } from 'bun:test';
import { format } from 'node:util';

GlobalRegistrator.register();

export type ConsoleErrorPattern = RegExp | string;

interface RecordedConsoleEntry {
  message: string;
  stackLite: string;
}

interface PendingExpectation {
  consumed: boolean;
  pattern: ConsoleErrorPattern;
}

export type ConsoleWarnPattern = ConsoleErrorPattern;

interface PendingWarnExpectation {
  consumed: boolean;
  pattern: ConsoleWarnPattern;
}

const originalConsoleError = console.error.bind(console);
const originalConsoleWarn = console.warn.bind(console);

let pendingExpectations: PendingExpectation[] = [];
let unexpectedErrors: RecordedConsoleEntry[] = [];
let pendingWarnExpectations: PendingWarnExpectation[] = [];
const warnings: RecordedConsoleEntry[] = [];

const captureStackLite = (): string => {
  const { stack } = new Error();

  return stack?.split('\n').slice(2, 5).join('\n') ?? '';
};

const matchesPattern = (
  message: string,
  pattern: ConsoleErrorPattern,
): boolean =>
  typeof pattern === 'string'
    ? message.includes(pattern)
    : pattern.test(message);

export const expectConsoleError = (pattern: ConsoleErrorPattern): void => {
  pendingExpectations.push({ consumed: false, pattern });
};

export const expectConsoleWarn = (pattern: ConsoleWarnPattern): void => {
  pendingWarnExpectations.push({ consumed: false, pattern });
};

console.error = (...args: unknown[]): void => {
  const message = format(...args);
  const expectation = pendingExpectations.find(
    (candidate) =>
      !candidate.consumed && matchesPattern(message, candidate.pattern),
  );

  if (expectation) {
    expectation.consumed = true;
    return;
  }

  originalConsoleError(...args);
  unexpectedErrors.push({ message, stackLite: captureStackLite() });
};

console.warn = (...args: unknown[]): void => {
  const message = format(...args);
  const expectation = pendingWarnExpectations.find(
    (candidate) =>
      !candidate.consumed && matchesPattern(message, candidate.pattern),
  );

  if (expectation) {
    expectation.consumed = true;
    return;
  }

  originalConsoleWarn(...args);
  warnings.push({ message, stackLite: captureStackLite() });
};

afterEach(() => {
  const unconsumed = pendingExpectations.filter(
    (expectation) => !expectation.consumed,
  );
  const unconsumedWarn = pendingWarnExpectations.filter(
    (expectation) => !expectation.consumed,
  );
  const unexpected = unexpectedErrors;

  pendingExpectations = [];
  pendingWarnExpectations = [];
  unexpectedErrors = [];

  const failureSections = [
    unexpected.length > 0
      ? [
          'Unexpected console.error call(s):',
          ...unexpected.map(
            (entry) => `- ${entry.message}\n${entry.stackLite}`,
          ),
        ].join('\n')
      : null,
    unconsumed.length > 0
      ? `expectConsoleError pattern(s) registered but never matched: ${unconsumed
          .map((expectation) => String(expectation.pattern))
          .join(', ')}`
      : null,
    unconsumedWarn.length > 0
      ? `expectConsoleWarn pattern(s) registered but never matched: ${unconsumedWarn
          .map((expectation) => String(expectation.pattern))
          .join(', ')}`
      : null,
  ].filter((section): section is string => section !== null);

  if (failureSections.length > 0) {
    throw new Error(failureSections.join('\n\n'));
  }
});

afterAll(() => {
  if (warnings.length > 0) {
    originalConsoleWarn(
      `[console.warn summary] ${warnings.length} warning(s) recorded across the suite.`,
    );
  }

  if (unexpectedErrors.length > 0) {
    const message = [
      'Unexpected console.error call(s) recorded after the last test finished:',
      ...unexpectedErrors.map((entry) => `- ${entry.message}`),
    ].join('\n');

    unexpectedErrors = [];
    throw new Error(message);
  }
});
