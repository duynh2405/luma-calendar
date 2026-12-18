/**
 * Base UI components of the design system. Keep this file small and generic;
 * feature-specific UI lives under src/features.
 */
import type { LucideIcon } from 'lucide-react-native';
import { type ComponentRef, type ReactNode, forwardRef } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  View,
  type ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardInset } from './keyboard';
import { font, radius, space, text, type Theme, TOUCH, useTheme } from './theme';

// --- Elevation & motion --------------------------------------------------------

/** Soft shadow per level: web uses a two-layer box-shadow, iOS shadow*, Android elevation. */
export function elevation(t: Theme, level: 'sm' | 'md' | 'lg'): ViewStyle {
  const spec = {
    sm: { y: 1, blur: 3, color: t.shadowSm, android: 1 },
    md: { y: 3, blur: 10, color: t.shadowMd, android: 3 },
    lg: { y: 8, blur: 24, color: t.shadowMd, android: 8 },
  }[level];
  if (Platform.OS === 'web') {
    return { boxShadow: `0 1px 2px ${t.shadowSm}, 0 ${spec.y}px ${spec.blur}px ${spec.color}` } as ViewStyle;
  }
  return { shadowColor: spec.color, shadowOpacity: 1, shadowRadius: spec.blur / 2, shadowOffset: { width: 0, height: spec.y }, elevation: spec.android };
}

const REDUCED_MOTION =
  Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Short web-only transition (150 ms); nothing on native or when the user asks for reduced motion. */
export function motion(): ViewStyle {
  if (Platform.OS !== 'web' || REDUCED_MOTION) return {};
  return { transitionProperty: 'background-color, border-color, box-shadow, opacity, transform', transitionDuration: '150ms' } as ViewStyle;
}

// --- Text ---------------------------------------------------------------------

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
interface TxtProps extends TextProps {
  size?: keyof typeof text;
  weight?: Weight;
  color?: keyof Theme | string;
  tabular?: boolean;
}

export function Txt({ size = 'md', weight = 'regular', color = 'text', tabular, style, ...rest }: TxtProps) {
  const t = useTheme();
  const c = color in t ? (t[color as keyof Theme] as string) : color;
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: font[weight], fontSize: text[size], color: c, lineHeight: Math.round(text[size] * 1.4) },
        tabular && ({ fontVariant: ['tabular-nums'] } as TextStyle),
        style,
      ]}
    />
  );
}

// --- Buttons ------------------------------------------------------------------

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label?: string;
  icon?: LucideIcon;
  variant?: Variant;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  title?: string;
  /** Override the foreground color (e.g. on a dark toast). */
  fg?: string;
}

export function Button({ label, icon: Icon, variant = 'secondary', size = 'md', style, title, disabled, fg, ...rest }: ButtonProps) {
  const t = useTheme();
  const palette: Record<Variant, { bg: string; fg: string; border: string; hover: string }> = {
    primary: { bg: t.accent, fg: t.accentText, border: t.accent, hover: t.accent },
    secondary: { bg: t.bg, fg: t.text, border: t.borderStrong, hover: t.surfaceHover },
    ghost: { bg: 'transparent', fg: t.text, border: 'transparent', hover: t.surfaceAlt },
    danger: { bg: t.bg, fg: t.danger, border: t.borderStrong, hover: t.dangerSoft },
  };
  const p = { ...palette[variant], ...(fg ? { fg } : {}) };
  // Icon-only buttons are always a full finger target; small text buttons may be a little lower.
  const h = TOUCH ? (label && size === 'sm' ? 40 : 44) : size === 'sm' ? 30 : 36;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title ?? label}
      disabled={disabled}
      {...(Platform.OS === 'web' && title ? ({ title } as object) : {})}
      {...rest}
      style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
        styles.button,
        {
          height: h,
          paddingHorizontal: label ? (size === 'sm' ? space.sm + 2 : space.md) : 0,
          width: label ? undefined : h,
          backgroundColor: hovered || pressed ? p.hover : p.bg,
          borderColor: p.border,
          opacity: disabled ? 0.45 : pressed && variant === 'primary' ? 0.88 : 1,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
        },
        variant === 'primary' && !disabled ? elevation(t, 'sm') : null,
        motion(),
        style,
      ]}
    >
      {Icon ? <Icon size={size === 'sm' ? 16 : 18} color={p.fg} strokeWidth={1.75} /> : null}
      {label ? (
        <Txt size={size === 'sm' ? 'sm' : 'md'} weight="medium" color={p.fg} numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </Txt>
      ) : null}
    </Pressable>
  );
}

export function IconButton(props: Omit<ButtonProps, 'label'> & { icon: LucideIcon; title: string }) {
  return <Button variant="ghost" {...props} />;
}

// --- Inputs -------------------------------------------------------------------

interface FieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  large?: boolean;
}

export const Field = forwardRef<ComponentRef<typeof TextInput>, FieldProps>(function Field({ label, error, large, style, ...rest }, ref) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      {label ? (
        <Txt size="sm" color="textMuted" weight="medium">
          {label}
        </Txt>
      ) : null}
      <TextInput
        ref={ref}
        placeholderTextColor={t.textFaint}
        {...rest}
        style={[
          styles.input,
          {
            borderColor: error ? t.danger : t.borderStrong,
            color: t.text,
            backgroundColor: t.bg,
            fontFamily: large ? font.semibold : font.regular,
            fontSize: large ? text.xl : text.md,
            minHeight: large || TOUCH ? 44 : 36,
          },
          rest.multiline && { minHeight: 80, paddingTop: 8, textAlignVertical: 'top' },
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          style,
        ]}
      />
      {error ? (
        <Txt size="sm" color="danger">
          {error}
        </Txt>
      ) : null}
    </View>
  );
});

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      onPress={() => onChange(!value)}
      style={styles.toggleRow}
    >
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <View style={[styles.track, { backgroundColor: value ? t.accent : t.borderStrong }, motion()]}>
        <View style={[styles.thumb, { transform: [{ translateX: value ? 16 : 0 }], backgroundColor: '#fff' }, elevation(t, 'sm'), motion()]} />
      </View>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  size = 'md',
  compact,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
  /** Narrower segments, so that many options fit a phone's width. */
  compact?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: t.surfaceAlt }]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[
              styles.segment,
              { minHeight: TOUCH ? 40 : size === 'sm' ? 26 : 30, minWidth: TOUCH && !compact ? 40 : undefined },
              compact && { paddingHorizontal: 4 },
              active && [{ backgroundColor: t.bg }, elevation(t, 'sm')],
              motion(),
            ]}
          >
            <Txt size="sm" weight={active ? 'semibold' : 'medium'} color={active ? 'text' : 'textMuted'} numberOfLines={1}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

// --- Dialog -------------------------------------------------------------------

export function Dialog({
  visible,
  onClose,
  title,
  children,
  footer,
  width = 440,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
  const window = useWindowDimensions();
  const room = { paddingTop: insets.top + space.lg, paddingBottom: (keyboard || insets.bottom) + space.lg };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.overlay }]} onPress={onClose} accessibilityLabel="close" />
      <View style={[styles.dialogWrap, room]} pointerEvents="box-none">
        <View
          accessibilityRole={Platform.OS === 'web' ? ('dialog' as never) : undefined}
          style={[styles.dialog, { backgroundColor: t.bg, borderColor: t.border, maxWidth: width }, elevation(t, 'lg')]}
        >
          <View style={[styles.dialogHeader, { borderBottomColor: t.border }]}>
            <Txt size="lg" weight="semibold">
              {title}
            </Txt>
          </View>
          <ScrollView style={{ flexShrink: 1, maxHeight: Math.min(560, window.height) }} contentContainerStyle={{ padding: space.lg, gap: space.md }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={[styles.dialogFooter, { borderTopColor: t.border }]}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.border }} />;
}

const styles = StyleSheet.create({
  button: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 10,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12, minHeight: TOUCH ? 44 : undefined },
  track: { width: 36, height: 20, borderRadius: 10, padding: 2 },
  thumb: { width: 16, height: 16, borderRadius: 8 },
  segmented: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: radius.md, padding: 2, gap: 2 },
  segment: { paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  dialogWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  dialog: {
    width: '100%',
    maxHeight: '100%',
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  dialogHeader: { paddingHorizontal: space.lg, paddingVertical: space.md, borderBottomWidth: 1 },
  dialogFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: space.sm,
    padding: space.md,
    borderTopWidth: 1,
  },
});

// --- Pressable with hover state (web) ----------------------------------------

type HoverState = { hovered?: boolean; pressed: boolean };
interface HoverPressableProps extends Omit<PressableProps, 'style'> {
  style: (s: HoverState) => StyleProp<ViewStyle>;
}

/** Pressable whose style callback also receives `hovered` (provided by react-native-web). */
export function HoverPressable({ style, ...rest }: HoverPressableProps) {
  return <Pressable {...rest} style={style as PressableProps['style']} />;
}
