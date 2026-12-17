import { describe, expect, mock, test } from 'bun:test';

interface ReactElementLike {
  props: Record<string, unknown>;
  type: unknown;
}

const isReactElementLike = (value: unknown): value is ReactElementLike =>
  typeof value === 'object' &&
  value !== null &&
  'type' in value &&
  'props' in value;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isStringReturningFunction = (value: unknown): value is () => string =>
  typeof value === 'function';

const FakeHomeIcon = (): null => null;

mock.module('../icons', () => ({
  getLoadedIcons: () => ({ Home: FakeHomeIcon }),
  loadIcons: () => Promise.resolve({ Home: FakeHomeIcon }),
}));

// eslint-disable-next-line no-restricted-syntax -- must load after mock.module registers the ../icons stub, which a hoisted static import would bypass; this file owns theme/icons.ts's mock via its own file-scoped ../icons specifier (not @mui/icons-material), keeping it isolated from icons.test.ts's cache-busted instances of the real module
const { B } = await import('../constants');

describe('B.Icon', () => {
  test('resolves a known icon name to the matching icon component', () => {
    const element = B.Icon({ className: 'w-4', name: 'Home' });
    if (!isReactElementLike(element)) {
      throw new Error('Expected B.Icon to return a React-element-like value');
    }

    expect(element.type).toBe(FakeHomeIcon);
    expect(element.props.className).toBe('w-4');
  });

  test('renders nothing for an unknown icon name', () => {
    expect(B.Icon({ name: 'DoesNotExist' })).toBeNull();
  });
});

describe('B.Styling', () => {
  test('the proxy resolves every accessed property to a function returning "inherit"', () => {
    const styling: unknown = new B.Styling();
    if (!isRecord(styling)) {
      throw new Error('Expected new B.Styling() to construct a proxy object');
    }

    const color = styling.color;
    const anythingElse = styling.anythingElse;
    if (
      !isStringReturningFunction(color) ||
      !isStringReturningFunction(anythingElse)
    ) {
      throw new Error(
        'Expected every accessed property to resolve to a callable',
      );
    }

    expect(color()).toBe('inherit');
    expect(anythingElse()).toBe('inherit');
  });
});

describe('B placeholder bindings', () => {
  test('mediaMinWidth, useLogic, usePublicFile, defineFunction and triggerEvent echo their arguments', () => {
    expect(B.mediaMinWidth('a', 'b')).toEqual(['a', 'b']);
    expect(B.useLogic(1, 2)).toEqual([1, 2]);
    expect(B.usePublicFile('file.png')).toEqual(['file.png']);
    expect(B.defineFunction('x')).toEqual(['x']);
    expect(B.triggerEvent('y')).toEqual(['y']);
  });

  test('useText joins the truthy string arguments', () => {
    expect(B.useText('Hello ', false, 'World')).toBe('Hello World');
  });

  test('DynamicContent wraps its text in double-curly interpolation markers', () => {
    expect(B.DynamicContent({ text: 'foo.bar' })).toBe('{{ foo.bar }}');
  });
});
