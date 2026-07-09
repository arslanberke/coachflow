import { useColorScheme } from 'react-native';

/**
 * Design tokens used outside of Tailwind classes (e.g. navigation options).
 * Keep these values in sync with `src/global.css` and `tailwind.config.js`.
 */
export const Colors = {
  primary: '#0A84FF',
  background: '#F5F5F7',
  surface: '#FFFFFF',
  ink: '#1C1C1E',
  inkSecondary: '#6E6E73',
  inkTertiary: '#AEAEB2',
  danger: '#FF3B30',
  success: '#34C759',
} as const;

export type ThemeColors = Record<keyof typeof Colors, string>;

export const DarkColors: ThemeColors = {
  primary: '#0A84FF',
  background: '#000000',
  surface: '#1C1C1E',
  ink: '#F5F5F7',
  inkSecondary: '#AEAEB2',
  inkTertiary: '#6E6E73',
  danger: '#FF3B30',
  success: '#34C759',
};

/** Theme-aware tokens for places Tailwind classes can't reach (nav bars, spinners). */
export function useThemeColors(): ThemeColors {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DarkColors : Colors;
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;
