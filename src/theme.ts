import { useMemo } from 'react';
import { Platform, useColorScheme } from 'react-native';

const light = {
  bg: '#F5EFE4',
  surface: '#FBF8F1',
  surfaceAlt: '#ECE4D3',
  ink: '#2E2820',
  inkSoft: '#6F6457',
  outline: '#2E2820',
  hairline: '#DCD2BE',
  accent: '#B5654A',
  accentInk: '#FBF8F1',
  sage: '#6F8E6C',
  sageSoft: '#DDE6D2',
  scrim: 'rgba(46, 40, 32, 0.35)',
};

const dark = {
  bg: '#1B1814',
  surface: '#26211B',
  surfaceAlt: '#302A22',
  ink: '#EFE6D6',
  inkSoft: '#A99D8A',
  outline: '#5C5245',
  hairline: '#363026',
  accent: '#D48B6B',
  accentInk: '#1B1814',
  sage: '#9DBA97',
  sageSoft: '#2F3A2C',
  scrim: 'rgba(0, 0, 0, 0.55)',
};

export type Palette = typeof light;

export const fonts = {
  display: Platform.select({ ios: 'Georgia', default: 'serif' }),
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
};

export const radius = { card: 18, pill: 999, sheet: 28 };
export const BORDER = 1.5;

// make must be a module-level function so the memo stays stable
export function useStyles<T>(make: (c: Palette) => T): T {
  const palette = useColorScheme() === 'dark' ? dark : light;
  return useMemo(() => make(palette), [make, palette]);
}
