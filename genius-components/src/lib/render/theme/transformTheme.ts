import type { BaseThemeValues } from './defaultBaseThemeValues';

export const transformTheme = (
  baseTheme: BaseThemeValues,
): Record<string, unknown> => {
  const { colors, typography, icons, borders, spacing, shadows } = baseTheme;

  // Transform typography to production format so it flattens to
  // --text-{prop}-{textstyle} (matches pages-compiler + pretty-betty).
  const text: {
    color: Record<string, string>;
    fontFamily: Record<string, string>;
    fontSize: Record<string, string>;
    fontStyle: Record<string, string>;
    fontWeight: Record<string, number>;
    letterSpacing: Record<string, string>;
    textTransform: Record<string, string>;
  } = {
    color: {},
    fontFamily: {},
    fontSize: {},
    fontStyle: {},
    fontWeight: {},
    letterSpacing: {},
    textTransform: {},
  };
  Object.keys(typography).forEach((key) => {
    const typographyItem = typography[key];
    text.color[key] = typographyItem.color;
    text.fontFamily[key] = typographyItem.fontFamily;
    text.fontSize[key] = typographyItem.mobileSize;
    text.fontStyle[key] = typographyItem.fontStyle;
    text.fontWeight[key] = parseInt(typographyItem.fontWeight, 10);
    text.letterSpacing[key] = typographyItem.letterSpacing;
    text.textTransform[key] = typographyItem.textTransform;
  });

  const fontSizesForBreakpoint = (
    sizeProp: 'tabletPortraitSize' | 'tabletLandscapeSize' | 'desktopSize',
  ): Record<string, string> =>
    Object.keys(typography).reduce<Record<string, string>>((acc, key) => {
      acc[key] = typography[key][sizeProp];
      return acc;
    }, {});

  // Transform spacing to match the expected format
  const spacingTransformed: Record<string, string> = {};
  Object.keys(spacing).forEach((key) => {
    spacingTransformed[key] = spacing[key].mobileSpacing;
  });

  return {
    color: colors,
    iconSize: icons,
    borderSize: borders.borderSize,
    borderRadius: borders.borderRadius,
    spacing: spacingTransformed,
    text,
    shadows,
    // Media queries for responsive design
    '@media (min-width: 600px)': {
      spacing: {
        small: spacing.small.tabletPortraitSpacing,
        medium: spacing.medium.tabletPortraitSpacing,
        large: spacing.large.tabletPortraitSpacing,
        xLarge: spacing.xLarge.tabletPortraitSpacing,
      },
      text: {
        fontSize: fontSizesForBreakpoint('tabletPortraitSize'),
      },
    },
    '@media (min-width: 960px)': {
      spacing: {
        small: spacing.small.tabletLandscapeSpacing,
        medium: spacing.medium.tabletLandscapeSpacing,
        large: spacing.large.tabletLandscapeSpacing,
        xLarge: spacing.xLarge.tabletLandscapeSpacing,
      },
      text: {
        fontSize: fontSizesForBreakpoint('tabletLandscapeSize'),
      },
    },
    '@media (min-width: 1200px)': {
      spacing: {
        small: spacing.small.desktopSpacing,
        medium: spacing.medium.desktopSpacing,
        large: spacing.large.desktopSpacing,
        xLarge: spacing.xLarge.desktopSpacing,
      },
      text: {
        fontSize: fontSizesForBreakpoint('desktopSize'),
      },
    },
  };
};
