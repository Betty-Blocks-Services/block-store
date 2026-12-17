import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';

import { InfoBanner } from '../InfoBanner';

afterEach(() => {
  cleanup();
});

describe('InfoBanner empty state', () => {
  test('renders nothing for an empty items list', () => {
    const { container } = render(<InfoBanner items={[]} />);

    expect(container.firstChild).toBeNull();
  });
});

describe('InfoBanner list rendering', () => {
  test('renders one list item per entry', () => {
    render(<InfoBanner items={['First issue', 'Second issue']} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('First issue')).toBeTruthy();
    expect(screen.getByText('Second issue')).toBeTruthy();
  });
});

describe('InfoBanner title', () => {
  test('renders a heading when title is given', () => {
    render(<InfoBanner items={['First issue']} title="Warnings" />);

    expect(screen.getByRole('heading', { name: 'Warnings' })).toBeTruthy();
  });

  test('renders no heading when title is omitted', () => {
    render(<InfoBanner items={['First issue']} />);

    expect(screen.queryByRole('heading')).toBeNull();
  });
});
