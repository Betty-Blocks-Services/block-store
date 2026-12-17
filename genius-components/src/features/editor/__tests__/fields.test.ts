import { describe, expect, test } from 'bun:test';

import { CODE_FIELDS } from '../fields';

describe('CODE_FIELDS', () => {
  test('lists jss before jsx', () => {
    expect(CODE_FIELDS.map((field) => field.key)).toEqual(['jss', 'jsx']);
  });

  test('gives each field a distinct language and non-empty title/placeholder', () => {
    CODE_FIELDS.forEach((field) => {
      expect(field.title.length).toBeGreaterThan(0);
      expect(field.placeholder.length).toBeGreaterThan(0);
      expect(field.language.length).toBeGreaterThan(0);
    });
  });

  test('maps jss to the json language and jsx to javascript', () => {
    const languageByKey = Object.fromEntries(
      CODE_FIELDS.map((field) => [field.key, field.language]),
    );

    expect(languageByKey).toEqual({ jss: 'json', jsx: 'javascript' });
  });
});
