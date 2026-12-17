import { describe, expect, test } from 'bun:test';

import type { DependencySpec } from '@/lib/dependencies';
import {
  getDependencyDetails,
  isValidDependency,
  joinPackageSpec,
  splitPackageSpec,
} from '../packageSpec';

describe('splitPackageSpec', () => {
  test('splits a scoped package with a version', () => {
    expect(splitPackageSpec('@betty-blocks/ui@1.2.3')).toEqual({
      name: '@betty-blocks/ui',
      version: '1.2.3',
    });
  });

  test('splits an unscoped package with a version', () => {
    expect(splitPackageSpec('lodash@4.17.21')).toEqual({
      name: 'lodash',
      version: '4.17.21',
    });
  });

  test('returns just the name when there is no version', () => {
    expect(splitPackageSpec('lodash')).toEqual({ name: 'lodash' });
  });

  test('does not misinterpret a scope-only "@" as a version separator', () => {
    expect(splitPackageSpec('@betty-blocks/ui')).toEqual({
      name: '@betty-blocks/ui',
    });
  });
});

describe('joinPackageSpec', () => {
  test('joins a name and version with "@"', () => {
    expect(joinPackageSpec('lodash', '4.17.21')).toBe('lodash@4.17.21');
  });

  test('returns just the name when the version is empty', () => {
    expect(joinPackageSpec('lodash', '')).toBe('lodash');
  });
});

describe('getDependencyDetails', () => {
  test('drops the package field and keeps the rest for a v1 spec', () => {
    const dependency: DependencySpec = {
      package: 'lodash@4.17.21',
      label: 'Lodash',
      imports: ['debounce'],
    };

    expect(getDependencyDetails(dependency)).toEqual({
      label: 'Lodash',
      imports: ['debounce'],
    });
  });

  test('drops the package field and keeps the rest for a v2 spec', () => {
    const dependency: DependencySpec = {
      package: 'lodash@4.17.21',
      imports: [{ as: 'debounce', import: ['debounce'] }],
    };

    expect(getDependencyDetails(dependency)).toEqual({
      imports: [{ as: 'debounce', import: ['debounce'] }],
    });
  });

  test('returns an empty object when there are no extra fields', () => {
    const dependency: DependencySpec = { package: 'lodash' };

    expect(getDependencyDetails(dependency)).toEqual({});
  });
});

describe('isValidDependency', () => {
  test('accepts a dependency whose package is a string', () => {
    expect(isValidDependency({ package: 'lodash' })).toBe(true);
  });

  test('rejects a degenerate object missing package', () => {
    expect(
      isValidDependency({ label: 'oops' } as unknown as DependencySpec),
    ).toBe(false);
  });

  test('rejects an entry whose package is not a string', () => {
    expect(
      isValidDependency({ package: 42 } as unknown as DependencySpec),
    ).toBe(false);
  });

  test('rejects a bare string entry', () => {
    expect(isValidDependency('lodash' as unknown as DependencySpec)).toBe(
      false,
    );
  });

  test('rejects null', () => {
    expect(isValidDependency(null as unknown as DependencySpec)).toBe(false);
  });
});
