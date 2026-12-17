import { describe, expect, test } from 'bun:test';

import type { LintMessage } from '@/shared/api';
import { isLintableField, toLintFieldMessages } from '../lintMessagesLogic';

const buildMessage = (overrides: Partial<LintMessage> = {}): LintMessage => ({
  column: 3,
  endColumn: 8,
  endLine: 2,
  line: 2,
  message: "'label' is assigned a value but never used.",
  ruleId: 'no-unused-vars',
  severity: 2,
  ...overrides,
});

describe('isLintableField', () => {
  test.each(['example', 'jsx', 'prefab'] as const)(
    '%s is lintable',
    (fieldKey) => {
      expect(isLintableField(fieldKey)).toBe(true);
    },
  );

  test.each(['jss', 'params', 'metadata', 'name'] as const)(
    '%s is not lintable',
    (fieldKey) => {
      expect(isLintableField(fieldKey)).toBe(false);
    },
  );
});

describe('toLintFieldMessages', () => {
  test('maps severity 2 to error and appends the rule id to the message', () => {
    const [message] = toLintFieldMessages([buildMessage()]);

    expect(message).toEqual({
      column: 3,
      endColumn: 8,
      endLine: 2,
      line: 2,
      message: "'label' is assigned a value but never used. (no-unused-vars)",
      severity: 'error',
    });
  });

  test('maps severity 1 to warning', () => {
    const [message] = toLintFieldMessages([buildMessage({ severity: 1 })]);

    expect(message.severity).toBe('warning');
  });

  test('keeps the message untouched when there is no rule id', () => {
    const [message] = toLintFieldMessages([
      buildMessage({ message: 'Unexpected token', ruleId: null }),
    ]);

    expect(message.message).toBe('Unexpected token');
  });

  test('drops fatal parse errors, which the syntax validator already reports', () => {
    const messages = toLintFieldMessages([
      buildMessage({ fatal: true, ruleId: null }),
      buildMessage(),
    ]);

    expect(messages).toHaveLength(1);
    expect(messages[0].severity).toBe('error');
  });

  test('returns an empty list for no messages', () => {
    expect(toLintFieldMessages([])).toEqual([]);
  });
});
