import { Platform, useColorScheme } from 'react-native';

import { useData } from '@/data/store';

import { dark, light, type Theme } from './tokens';

export type { Theme };

export function useTheme(): Theme & { scheme: 'light' | 'dark' } {
  const pref = useData((s) => s.settings.theme);
  const system = useColorScheme();
  const scheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
  return scheme === 'dark' ? { ...dark, scheme } : { ...light, scheme };
}

/** Hex color + alpha → rgba() */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 5, md: 8, lg: 12 } as const;

export const font = {
  regular: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  semibold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
} as const;

export const text = {
  xs: 11,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const BREAKPOINT = { tablet: 768, desktop: 1100 } as const;

/** Finger input (the app, or a phone / tablet browser): controls grow to about 44px. Mouse desktops keep the compact sizes. */
export const TOUCH = Platform.OS !== 'web' || (typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches);
