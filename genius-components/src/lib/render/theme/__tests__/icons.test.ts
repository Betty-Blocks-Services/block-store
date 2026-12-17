import { describe, expect, mock, test } from 'bun:test';

const FakeIconA = (): null => null;
const FakeIconB = (): null => null;
const FAKE_MUI_ICONS = { FakeIconA, FakeIconB };

mock.module('@mui/icons-material', () => FAKE_MUI_ICONS);

// eslint-disable-next-line no-restricted-syntax -- cache-busted once for this file so every test below shares the same fresh `../icons` module instance (and its module-level loadedIcons/pendingLoad singleton state); a single shared instance keeps bun's coverage report attributing hits to one module record instead of splitting them across several cache-busted instances. `@mui/icons-material` is mocked above and has no other consumer in this suite, so it is left mocked for the rest of the process.
const { getLoadedIcons, loadIcons } = await import(
  `../icons?iconsTest=${Date.now()}`
);

describe('loadIcons / getLoadedIcons', () => {
  test('getLoadedIcons returns null before anything has loaded', () => {
    expect(getLoadedIcons()).toBeNull();
  });

  test('a concurrent loadIcons call while the first is pending returns the same promise', async () => {
    const first = loadIcons();
    const concurrent = loadIcons();

    expect(concurrent).toBe(first);
    await first;
  });

  test('loadIcons has populated the cache after the first load resolved', () => {
    expect(getLoadedIcons()).toEqual(FAKE_MUI_ICONS);
  });

  test('loadIcons after the cache is populated short-circuits to a fresh resolved promise each call', async () => {
    const callA = loadIcons();
    const callB = loadIcons();

    expect(callA).not.toBe(callB);
    await expect(callA).resolves.toEqual(FAKE_MUI_ICONS);
    await expect(callB).resolves.toEqual(FAKE_MUI_ICONS);
  });
});
