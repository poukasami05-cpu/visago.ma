export const colors = {
  ink: '#0E1B2C',
  navy: '#12305A',
  navy2: '#1C4580',
  gold: '#A8792F',
  goldLight: '#D7B676',
  goldSoft: '#F5EDDF',
  paper: '#FAF8F4',
  surface: '#FFFFFF',
  line: '#E4E0D8',
  line2: '#D6D0C4',
  ok: '#1E7A4C',
  error: '#B3261E',
} as const;

export type ColorToken = keyof typeof colors;

export const fonts = {
  heading: 'Fraunces',
  body: 'Inter',
  fallbackHeading: 'Georgia, "Times New Roman", serif',
  fallbackBody: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
} as const;

export const breakpoints = {
  mobile: 360,
  tablet: 768,
  desktop: 1280,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 38,
  '5xl': 48,
} as const;

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const lineHeight = {
  tight: 1.15,
  snug: 1.3,
  normal: 1.5,
  relaxed: 1.65,
} as const;

/** Motion : 150–300 ms, ease-out. Respecter prefers-reduced-motion côté UI. */
export const motion = {
  fastMs: 150,
  normalMs: 250,
  slowMs: 300,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  easingCss: 'ease-out',
} as const;

export const zIndex = {
  base: 0,
  dropdown: 1000,
  sticky: 1100,
  overlay: 1200,
  modal: 1300,
  toast: 1400,
} as const;

export const designTokens = {
  colors,
  fonts,
  breakpoints,
  radii,
  spacing,
  fontSize,
  fontWeight,
  lineHeight,
  motion,
  zIndex,
} as const;

export type DesignTokens = typeof designTokens;
