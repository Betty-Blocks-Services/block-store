import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { collapseFunction } from '../collapseFunction';

const STORE = path.join(import.meta.dir, '../../store/interactions');

const interactionNames = readdirSync(STORE, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

describe('collapseFunction: round-trips every store/interactions function.js idempotently', () => {
  test.each(interactionNames)('%s', (name) => {
    const source = readFileSync(path.join(STORE, name, 'function.js'), 'utf8');
    const collapsed = collapseFunction(source);

    expect(collapseFunction(collapsed)).toBe(collapsed);
    expect(collapsed).not.toContain('\n');
  });
});

describe('collapseFunction', () => {
  test('wraps a bare single-param arrow in parens at the top level only', () => {
    expect(collapseFunction('url => history.push(url)')).toBe(
      '(url) => history.push(url)',
    );
  });

  test('leaves a nested single-param arrow unparenthesized', () => {
    expect(collapseFunction('(items) => items.map(item => item.id)')).toBe(
      '(items) => items.map(item => item.id)',
    );
  });

  test('leaves a zero-param arrow untouched', () => {
    expect(collapseFunction('() => {}')).toBe('() => {}');
  });

  test('collapses a multi-line block body onto a single line', () => {
    const source = `(value) => {
      if (value) {
        return value;
      }
    };`;

    expect(collapseFunction(source)).toBe(
      '(value) => { if (value) { return value; } }',
    );
  });

  test('throws when the source is not a single expression statement', () => {
    expect(() => collapseFunction('const value = 1;')).toThrow(
      'Expected a single expression statement, got "VariableDeclaration"',
    );
  });
});
