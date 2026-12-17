interface TypographyStyle {
  color: string;
  desktopSize: string;
  fontFamily: string;
  fontStyle: string;
  fontWeight: string;
  letterSpacing: string;
  mobileSize: string;
  tabletLandscapeSize: string;
  tabletPortraitSize: string;
  textTransform: string;
}

interface SpacingStep {
  desktopSpacing: string;
  mobileSpacing: string;
  tabletLandscapeSpacing: string;
  tabletPortraitSpacing: string;
}

export interface BaseThemeValues {
  borders: {
    borderRadius: Record<string, string>;
    borderSize: Record<string, string>;
  };
  colors: Record<string, string>;
  icons: Record<string, string>;
  shadows: Record<string, string>;
  spacing: Record<string, SpacingStep>;
  typography: Record<string, TypographyStyle>;
}

export const defaultBaseThemeValues: BaseThemeValues = {
  colors: {
    // TailwindUI inspired color palette based on crawler analysis
    primary: '#4f46e5', // indigo-600 - most used primary color
    primaryHover: '#4338ca', // indigo-700 - hover state
    primaryLight: '#6366f1', // indigo-500 - lighter variant
    secondary: '#6b7280', // gray-500 - secondary actions
    success: '#16a34a', // green-600 - success states
    info: '#0ea5e9', // sky-500 - info states
    warning: '#eab308', // yellow-500 - warning states
    danger: '#dc2626', // red-600 - error states
    black: '#000',
    white: '#fff',
    // Gray scale based on TailwindUI patterns
    dark: '#111827', // gray-900 - primary text color
    medium: '#6b7280', // gray-500 - secondary text
    light: '#f9fafb', // gray-50 - light backgrounds
    accent1: '#e5e7eb', // gray-200 - subtle borders
    accent2: '#9ca3af', // gray-400 - muted text
    accent3: '#374151', // gray-700 - dark secondary text
    // Custom gradient colors from analysis
    gradientFrom: '#ff80b5', // Custom pink gradient start
    gradientTo: '#9089fc', // Custom purple gradient end
  },
  typography: {
    title1: {
      color: '#111827', // gray-900 - primary text color (most used)
      desktopSize: '4.5rem', // text-7xl equivalent from TailwindUI hero
      tabletLandscapeSize: '4rem',
      tabletPortraitSize: '3.5rem',
      mobileSize: '3rem', // text-5xl equivalent (mobile hero size)
      fontFamily: 'system-ui, -apple-system, sans-serif', // Modern system font stack
      textTransform: 'inherit',
      fontWeight: '600', // font-semibold (most used weight - 174 occurrences)
      fontStyle: 'normal',
      letterSpacing: '-0.025em', // tracking-tight for large headings
    },
    title2: {
      color: '#000000',
      desktopSize: '3.75rem',
      tabletLandscapeSize: '3.25rem',
      tabletPortraitSize: '3.25rem',
      mobileSize: '2.4375rem',
      fontFamily: 'Roboto, sans-serif',
      textTransform: 'inherit',
      fontWeight: '300',
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
    title3: {
      color: '#000000',
      desktopSize: '3rem',
      tabletLandscapeSize: '2.75rem',
      tabletPortraitSize: '2.5rem',
      mobileSize: '1.6875rem',
      fontFamily: 'Roboto, sans-serif',
      textTransform: 'inherit',
      fontWeight: '400',
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
    title4: {
      color: '#000000',
      desktopSize: '2.125rem',
      tabletLandscapeSize: '1.625rem',
      tabletPortraitSize: '1.625rem',
      mobileSize: '1.25rem',
      fontFamily: 'Roboto, sans-serif',
      textTransform: 'inherit',
      fontWeight: '400',
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
    title5: {
      color: '#000000',
      desktopSize: '1.5rem',
      tabletLandscapeSize: '1.375rem',
      tabletPortraitSize: '1.25rem',
      mobileSize: '1.125rem',
      fontFamily: 'Roboto, sans-serif',
      textTransform: 'inherit',
      fontWeight: '400',
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
    title6: {
      color: '#000000',
      desktopSize: '1.25rem',
      tabletLandscapeSize: '1.125rem',
      tabletPortraitSize: '1.125rem',
      mobileSize: '1rem',
      fontFamily: 'Roboto, sans-serif',
      textTransform: 'inherit',
      fontWeight: '500',
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
    body1: {
      color: '#000000',
      desktopSize: '1rem',
      tabletLandscapeSize: '1rem',
      tabletPortraitSize: '1rem',
      mobileSize: '0.875rem',
      fontFamily: 'Roboto, sans-serif',
      textTransform: 'inherit',
      fontWeight: '400',
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
    body2: {
      color: '#000000',
      desktopSize: '0.875rem',
      tabletLandscapeSize: '0.875rem',
      tabletPortraitSize: '0.875rem',
      mobileSize: '0.75rem',
      fontFamily: 'Roboto, sans-serif',
      textTransform: 'inherit',
      fontWeight: '400',
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
    button: {
      color: '#ffffff',
      desktopSize: '0.875rem', // text-sm equivalent (most common button size)
      tabletLandscapeSize: '0.875rem',
      tabletPortraitSize: '0.875rem',
      mobileSize: '0.875rem',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      textTransform: 'inherit', // TailwindUI buttons don't use uppercase
      fontWeight: '600', // font-semibold (TailwindUI button standard)
      fontStyle: 'normal',
      letterSpacing: 'normal',
    },
  },
  icons: {
    iconSmall: '2.125rem',
    iconMedium: '3rem',
    iconLarge: '3.75rem',
    iconXLarge: '6rem',
  },
  borders: {
    borderSize: {
      small: '0.0625rem',
      medium: '0.125rem',
      large: '0.25rem',
      xLarge: '0.5rem',
    },
    borderRadius: {
      // Based on TailwindUI crawler analysis - rounded-md is most common (94 uses)
      small: '0.125rem', // rounded-sm equivalent
      medium: '0.375rem', // rounded-md equivalent (most used - 47% of cases)
      large: '0.5rem', // rounded-lg equivalent (26% of cases)
      xLarge: '0.75rem', // rounded-xl equivalent
      full: '9999px', // rounded-full (33% of cases, for avatars/buttons)
    },
  },
  spacing: {
    // Based on TailwindUI spacing analysis - py-2 (94 uses), px-3 (54 uses), px-4 (53 uses)
    small: {
      desktopSpacing: '0.5rem', // py-2 equivalent
      tabletLandscapeSpacing: '0.5rem',
      tabletPortraitSpacing: '0.375rem', // py-1.5 equivalent
      mobileSpacing: '0.375rem',
    },
    medium: {
      desktopSpacing: '0.75rem', // px-3 equivalent (most common horizontal)
      tabletLandscapeSpacing: '0.75rem',
      tabletPortraitSpacing: '0.5rem',
      mobileSpacing: '0.5rem',
    },
    large: {
      desktopSpacing: '1rem', // px-4 equivalent (second most common)
      tabletLandscapeSpacing: '1rem',
      tabletPortraitSpacing: '0.75rem',
      mobileSpacing: '0.75rem',
    },
    xLarge: {
      desktopSpacing: '1.5rem', // px-6 equivalent (larger containers)
      tabletLandscapeSpacing: '1.5rem',
      tabletPortraitSpacing: '1rem',
      mobileSpacing: '1rem',
    },
    xxLarge: {
      desktopSpacing: '2rem', // px-8 equivalent (max containers)
      tabletLandscapeSpacing: '2rem',
      tabletPortraitSpacing: '1.5rem',
      mobileSpacing: '1.5rem',
    },
  },
  shadows: {
    // Based on TailwindUI shadow analysis - shadow-xs (20 uses), shadow-lg (8 uses)
    subtle: '0 1px 2px 0 rgb(0 0 0 / 0.05)', // shadow-xs equivalent (most used)
    small: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)', // shadow-sm
    medium: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', // shadow-md
    large: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)', // shadow-lg (second most used)
    xLarge:
      '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)', // shadow-xl
    xxLarge: '0 25px 50px -12px rgb(0 0 0 / 0.25)', // shadow-2xl (maximum elevation)
  },
};
