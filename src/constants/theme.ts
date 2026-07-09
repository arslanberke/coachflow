/**
 * Design tokens used outside of Tailwind classes (e.g. navigation options).
 * Keep these values in sync with `tailwind.config.js`.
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

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;
