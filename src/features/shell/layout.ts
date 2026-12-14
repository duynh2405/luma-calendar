import { useWindowDimensions } from 'react-native';

import { BREAKPOINT } from '@/ui/theme';

export function useLayout() {
  const { width } = useWindowDimensions();
  return { isDesktop: width >= BREAKPOINT.desktop, isTablet: width >= BREAKPOINT.tablet };
}
