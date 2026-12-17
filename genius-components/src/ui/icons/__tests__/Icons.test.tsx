import type { ReactElement } from 'react';
import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';

import * as Icons from '../Icons';
import type { IconProps } from '../Icons';

type IconComponent = (props: IconProps) => ReactElement;

const iconEntries = Object.entries(Icons).filter(
  (entry): entry is [string, IconComponent] => typeof entry[1] === 'function',
);

afterEach(() => {
  cleanup();
});

describe('Icon components', () => {
  test.each(iconEntries)(
    '%s renders exactly one aria-hidden svg and forwards className',
    (_name, Icon) => {
      const { container } = render(<Icon className="custom-icon" />);

      const svgs = container.querySelectorAll('svg');

      expect(svgs).toHaveLength(1);
      expect(svgs[0]?.getAttribute('aria-hidden')).toBe('true');
      expect(svgs[0]?.getAttribute('class')).toBe('custom-icon');
    },
  );

  test('covers every currently exported icon', () => {
    expect(iconEntries.length).toBeGreaterThanOrEqual(11);
  });
});
