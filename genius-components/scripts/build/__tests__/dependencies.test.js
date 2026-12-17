import { describe, expect, test } from 'bun:test';

import { splitDependencies } from '../dependencies.js';

describe('splitDependencies', () => {
  test('keeps the imports of a v2 dependency in the shape the store declares', () => {
    const dependency = {
      package: '@utrecht/component-library-react@14.0.1',
      imports: [
        { as: 'NLDesign', subpath: 'css-module', import: ['BreadcrumbNav'] },
        {
          as: 'Links',
          import: { default: 'Link', named: { LinkList: 'List' } },
        },
        { as: 'AutoNumeric', import: 'default' },
      ],
    };

    expect(splitDependencies([dependency])).toEqual({
      dependenciesV2: [dependency],
    });
  });

  test('puts v1 and v2 dependencies in their own field', () => {
    const v1 = {
      label: 'Chart',
      package: 'chart.js@4.0.0',
      imports: ['Chart'],
    };
    const v2 = { package: 'tokens@1.0.0', stylesheets: ['dist/root.css'] };

    expect(splitDependencies([v1, v2])).toEqual({
      dependencies: [v1],
      dependenciesV2: [v2],
    });
  });

  test('returns nothing without dependencies', () => {
    expect(splitDependencies([])).toEqual({});
    expect(splitDependencies(undefined)).toEqual({});
  });
});
