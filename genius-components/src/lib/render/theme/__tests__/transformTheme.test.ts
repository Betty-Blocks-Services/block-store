import { describe, expect, test } from 'bun:test';

import type { BaseThemeValues } from '../defaultBaseThemeValues';
import { transformTheme } from '../transformTheme';

interface BreakpointShape {
  spacing: Record<string, string>;
  text: { fontSize: Record<string, string> };
}

const isBreakpointShape = (value: unknown): value is BreakpointShape =>
  typeof value === 'object' &&
  value !== null &&
  'spacing' in value &&
  'text' in value;

const readBreakpoint = (
  theme: Record<string, unknown>,
  key: string,
): BreakpointShape => {
  const breakpoint = theme[key];
  if (!isBreakpointShape(breakpoint)) {
    throw new Error(`Expected "${key}" to be a breakpoint object`);
  }
  return breakpoint;
};

const baseTheme: BaseThemeValues = {
  borders: {
    borderRadius: { medium: '0.375rem' },
    borderSize: { medium: '0.125rem' },
  },
  colors: { primary: '#4f46e5' },
  icons: { iconMedium: '3rem' },
  shadows: { medium: '0 4px 6px rgb(0 0 0 / 0.1)' },
  spacing: {
    large: {
      desktopSpacing: '1rem',
      mobileSpacing: '0.75rem',
      tabletLandscapeSpacing: '0.9rem',
      tabletPortraitSpacing: '0.8rem',
    },
    medium: {
      desktopSpacing: '0.75rem',
      mobileSpacing: '0.5rem',
      tabletLandscapeSpacing: '0.7rem',
      tabletPortraitSpacing: '0.6rem',
    },
    small: {
      desktopSpacing: '0.5rem',
      mobileSpacing: '0.375rem',
      tabletLandscapeSpacing: '0.45rem',
      tabletPortraitSpacing: '0.4rem',
    },
    xLarge: {
      desktopSpacing: '1.5rem',
      mobileSpacing: '1rem',
      tabletLandscapeSpacing: '1.25rem',
      tabletPortraitSpacing: '1.1rem',
    },
  },
  typography: {
    title1: {
      color: '#111827',
      desktopSize: '4.5rem',
      fontFamily: 'system-ui',
      fontStyle: 'normal',
      fontWeight: '600',
      letterSpacing: '-0.025em',
      mobileSize: '3rem',
      tabletLandscapeSize: '4rem',
      tabletPortraitSize: '3.5rem',
      textTransform: 'inherit',
    },
  },
};

describe('transformTheme', () => {
  test('maps colors, icon sizes and border tokens straight through', () => {
    const theme = transformTheme(baseTheme);

    expect(theme.color).toEqual({ primary: '#4f46e5' });
    expect(theme.iconSize).toEqual({ iconMedium: '3rem' });
    expect(theme.borderSize).toEqual({ medium: '0.125rem' });
    expect(theme.borderRadius).toEqual({ medium: '0.375rem' });
    expect(theme.shadows).toEqual({ medium: '0 4px 6px rgb(0 0 0 / 0.1)' });
  });

  test('flattens typography into per-property maps keyed by text style', () => {
    const theme = transformTheme(baseTheme);

    expect(theme.text).toEqual({
      color: { title1: '#111827' },
      fontFamily: { title1: 'system-ui' },
      fontSize: { title1: '3rem' },
      fontStyle: { title1: 'normal' },
      fontWeight: { title1: 600 },
      letterSpacing: { title1: '-0.025em' },
      textTransform: { title1: 'inherit' },
    });
  });

  test('maps mobile spacing as the base spacing scale', () => {
    const theme = transformTheme(baseTheme);

    expect(theme.spacing).toEqual({
      large: '0.75rem',
      medium: '0.5rem',
      small: '0.375rem',
      xLarge: '1rem',
    });
  });

  test('emits a tablet-portrait breakpoint using tabletPortraitSize/Spacing', () => {
    const theme = transformTheme(baseTheme);
    const breakpoint = readBreakpoint(theme, '@media (min-width: 600px)');

    expect(breakpoint.spacing).toEqual({
      large: '0.8rem',
      medium: '0.6rem',
      small: '0.4rem',
      xLarge: '1.1rem',
    });
    expect(breakpoint.text.fontSize).toEqual({ title1: '3.5rem' });
  });

  test('emits a tablet-landscape breakpoint using tabletLandscapeSize/Spacing', () => {
    const theme = transformTheme(baseTheme);
    const breakpoint = readBreakpoint(theme, '@media (min-width: 960px)');

    expect(breakpoint.spacing).toEqual({
      large: '0.9rem',
      medium: '0.7rem',
      small: '0.45rem',
      xLarge: '1.25rem',
    });
    expect(breakpoint.text.fontSize).toEqual({ title1: '4rem' });
  });

  test('emits a desktop breakpoint using desktopSize/Spacing', () => {
    const theme = transformTheme(baseTheme);
    const breakpoint = readBreakpoint(theme, '@media (min-width: 1200px)');

    expect(breakpoint.spacing).toEqual({
      large: '1rem',
      medium: '0.75rem',
      small: '0.5rem',
      xLarge: '1.5rem',
    });
    expect(breakpoint.text.fontSize).toEqual({ title1: '4.5rem' });
  });
});
