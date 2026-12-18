import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Txt } from './primitives';
import { space, useTheme } from './theme';

/** Calm placeholder for a list with nothing in it: icon, title, optional hint. */
export function EmptyState({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.lg }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: t.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={24} color={t.textFaint} strokeWidth={1.75} />
      </View>
      <Txt weight="semibold" color="textMuted" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      {hint ? (
        <Txt size="sm" color="textFaint" style={{ textAlign: 'center', maxWidth: 320 }}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}
