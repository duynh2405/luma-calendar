import { Bell, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { customReminderMinutes, type ReminderUnit as Unit } from '@/core/reminders/custom';
import { useLocale } from '@/i18n';
import { Button, Segmented, Txt } from '@/ui/primitives';
import { radius, TOUCH, useTheme, withAlpha } from '@/ui/theme';

const PRESETS = [0, 10, 30, 60, 1440];
export function reminderLabel(min: number, vi: boolean): string {
  if (min === 0) return vi ? 'Đúng giờ' : 'At start';
  if (min % 10080 === 0) return vi ? `${min / 10080} tuần trước` : `${min / 10080} wk before`;
  if (min % 1440 === 0) return vi ? `${min / 1440} ngày trước` : `${min / 1440} d before`;
  if (min % 60 === 0) return vi ? `${min / 60} giờ trước` : `${min / 60} h before`;
  return vi ? `${min} phút trước` : `${min} min before`;
}

/** Toggle chips for reminder offsets (minutes before start / due). Values outside the presets are kept. */
export function ReminderPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const t = useTheme();
  const vi = useLocale() === 'vi';
  const all = [...new Set([...PRESETS, ...value])].sort((a, b) => a - b);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState<Unit>('day');
  const custom = customReminderMinutes(amount, unit);
  const addCustom = () => {
    if (custom === null) return;
    if (!value.includes(custom)) onChange([...value, custom].sort((a, b) => a - b));
    setAmount('');
    setOpen(false);
  };
  const toggle = (m: number) => onChange(value.includes(m) ? value.filter((x) => x !== m) : [...value, m].sort((a, b) => a - b));
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.head}>
        <Bell size={16} color={t.textMuted} strokeWidth={1.75} />
        <Txt size="sm" color="textMuted">
          {vi ? 'Nhắc việc' : 'Reminders'}
        </Txt>
      </View>
      <View style={styles.chips}>
        {all.map((m) => {
          const on = value.includes(m);
          return (
            <Pressable
              key={m}
              onPress={() => toggle(m)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.chip, { borderColor: on ? t.accent : t.border, backgroundColor: on ? withAlpha(t.accent, 0.14) : 'transparent' }]}
            >
              <Txt size="sm" color={on ? 'accent' : 'textMuted'} weight={on ? 'semibold' : 'regular'}>
                {reminderLabel(m, vi)}
              </Txt>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => setOpen(!open)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={vi ? 'Thêm nhắc tự chọn' : 'Add a custom reminder'}
          style={[styles.chip, { borderColor: open ? t.accent : t.border, flexDirection: 'row', alignItems: 'center', gap: 4 }]}
        >
          <Plus size={13} color={t.textMuted} strokeWidth={2} />
          <Txt size="sm" color="textMuted">{vi ? 'Tự chọn' : 'Custom'}</Txt>
        </Pressable>
      </View>
      {open ? (
        <View style={{ gap: 8, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <TextInput
              value={amount}
              onChangeText={(v) => setAmount(v.replace(/\D/g, '').slice(0, 5))}
              onSubmitEditing={addCustom}
              keyboardType="number-pad"
              inputMode="numeric"
              placeholder="2"
              placeholderTextColor={t.textFaint}
              accessibilityLabel={vi ? 'Số lượng' : 'Amount'}
              style={{ width: 72, height: 44, borderWidth: 1, borderColor: t.borderStrong, borderRadius: radius.md, paddingHorizontal: 10, color: t.text }}
            />
            <Segmented
              size="sm"
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'minute', label: vi ? 'phút' : 'min' },
                { value: 'hour', label: vi ? 'giờ' : 'hours' },
                { value: 'day', label: vi ? 'ngày' : 'days' },
                { value: 'week', label: vi ? 'tuần' : 'weeks' },
              ]}
            />
            <Button size="sm" variant="primary" label={vi ? 'Thêm' : 'Add'} disabled={custom === null} onPress={addCustom} />
          </View>
          <Txt size="xs" color={amount && custom === null ? 'danger' : 'textMuted'}>
            {vi ? 'Nhắc trước giờ bắt đầu, tối đa 365 ngày.' : 'Before the start, up to 365 days.'}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 10, minHeight: TOUCH ? 40 : 28, justifyContent: 'center' },
});
