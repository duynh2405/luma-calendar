/** Commands + global search across events and tasks (accent-insensitive). Ctrl+K or "/"; arrows and Enter to choose. */
import { router } from 'expo-router';
import { CalendarDays, CheckSquare, ChevronRight, Repeat } from 'lucide-react-native';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CalendarEvent, Task } from '@/core/model/types';
import { asInstance } from '@/core/recurrence/expand';
import { matchesQuery } from '@/core/text/normalize';
import { instantToWall } from '@/core/time/zone';
import { eventColor, taskColor, useData } from '@/data/store';
import { formatShortDate, useLocale, useT } from '@/i18n';
import { HoverPressable, Txt } from '@/ui/primitives';
import { useKeyboardInset } from '@/ui/keyboard';
import { BREAKPOINT, font, radius, text, TOUCH, useTheme } from '@/ui/theme';

import { eventTimeLabel } from '../calendar/shared';
import { useUi } from '../calendar/ui-store';
import { buildCommands, type Command } from './commands';

const MAX = 40;

interface Result {
  kind: 'event' | 'task';
  id: string;
  title: string;
  sub: string;
  color: string;
  day: string | null;
  recurring: boolean;
}

export function SearchDialog() {
  const open = useUi((s) => s.searchOpen);
  if (!open) return null;
  return <SearchBody />;
}

function SearchBody() {
  const t = useTheme();
  const T = useT();
  const locale = useLocale();
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState(0);
  const { events, tasks, calendars, settings } = useData();
  const close = () => useUi.getState().setSearch(false);
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
  const phone = useWindowDimensions().width < BREAKPOINT.tablet;

  // The list follows the typing a moment later, so letters never wait for the search.
  const query = useDeferredValue(q);
  const find = useCallback(
    (text: string): Result[] => {
      if (!text.trim()) return [];
      // Collect and sort first; only the few that are shown get their text formatted.
      const hits: { day: string | null; event?: CalendarEvent; task?: Task }[] = [];
      for (const e of Object.values(events)) {
        if (e.deletedAt || e.recurrenceMasterId) continue;
        const cal = calendars[e.calendarId];
        if (!cal || cal.deletedAt) continue;
        if (!matchesQuery(`${e.title} ${e.location} ${e.description} ${cal.name}`, text)) continue;
        hits.push({ day: e.allDay ? e.start : instantToWall(e.start, settings.timeZone).day, event: e });
      }
      for (const tk of Object.values(tasks)) {
        if (tk.deletedAt) continue;
        const cal = tk.calendarId ? calendars[tk.calendarId] : undefined;
        if (!matchesQuery(`${tk.title} ${tk.notes} ${tk.tags.join(' ')} ${cal?.name ?? ''}`, text)) continue;
        hits.push({ day: tk.dueDay, task: tk });
      }
      // Upcoming first, then most recent past.
      return hits
        .sort((a, b) => ((a.day ?? '9999') < (b.day ?? '9999') ? 1 : -1))
        .slice(0, MAX)
        .map(({ day, event: e, task: tk }): Result => {
          if (e) {
            return {
              kind: 'event',
              id: e.id,
              title: e.title,
              sub: [formatShortDate(locale, day!), e.allDay ? T('allDay') : eventTimeLabel(e, settings.timeZone, settings.timeFormat), e.location, calendars[e.calendarId].name]
                .filter(Boolean)
                .join(' · '),
              color: eventColor(e, calendars),
              day,
              recurring: !!e.recurrence,
            };
          }
          const cal = tk!.calendarId ? calendars[tk!.calendarId] : undefined;
          return {
            kind: 'task',
            id: tk!.id,
            title: tk!.title,
            sub: [T(`st.${tk!.status}` as never), day ? formatShortDate(locale, day) : T('noDate'), cal?.name].filter(Boolean).join(' · '),
            color: taskColor(tk!, calendars),
            day,
            recurring: !!tk!.recurrence,
          };
        });
    },
    [events, tasks, calendars, settings, locale, T],
  );
  const results = useMemo(() => find(query), [find, query]);

  // Nothing typed: the whole command list. Typing: up to 5 matching commands above the results.
  const findCommands = useCallback(
    (text: string) => {
      const all = buildCommands(T);
      return text.trim() ? all.filter((c) => matchesQuery(c.label, text)).slice(0, 5) : all;
    },
    [T],
  );
  const commands = useMemo(() => findCommands(query), [findCommands, query]);
  const total = commands.length + results.length;

  function runCommand(c: Command) {
    close();
    c.run();
  }

  function choose(i: number) {
    // Enter pressed before the list caught up: search for what is typed now.
    const cmds = query === q ? commands : findCommands(q);
    const found = query === q ? results : find(q);
    if (i < cmds.length) runCommand(cmds[i]);
    else if (found[i - cmds.length]) openResult(found[i - cmds.length]);
  }

  function openResult(r: Result) {
    close();
    if (r.kind === 'task') {
      useUi.getState().openTask(r.id);
      return;
    }
    const e = useData.getState().events[r.id];
    if (!e) return;
    if (r.day) useUi.getState().setCursor(r.day);
    useUi.getState().openEditor({ mode: 'edit', id: r.id, instance: asInstance(e) });
    router.replace('/calendar');
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.overlay }]} onPress={close} />
      <View style={[styles.wrap, phone && { paddingTop: insets.top + 8, paddingBottom: (keyboard || insets.bottom) + 8 }]} pointerEvents="box-none">
        <View style={[styles.box, { backgroundColor: t.bg, borderColor: t.border, shadowColor: t.shadow }]}>
          <TextInput
            autoFocus
            value={q}
            onChangeText={(v) => {
              setQ(v);
              setPicked(0);
            }}
            onKeyPress={(e) => {
              const step = e.nativeEvent.key === 'ArrowDown' ? 1 : e.nativeEvent.key === 'ArrowUp' ? -1 : 0;
              if (!step || !total) return;
              e.preventDefault();
              setPicked((picked + step + total) % total);
            }}
            placeholder={T('searchPlaceholder')}
            placeholderTextColor={t.textFaint}
            onSubmitEditing={() => choose(picked)}
            style={[styles.input, { color: t.text, borderBottomColor: t.border }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
          />
          <ScrollView style={{ flexShrink: 1, maxHeight: phone ? undefined : 440 }} keyboardShouldPersistTaps="handled">
            {query.trim() && !total ? (
              <Txt color="textMuted" style={{ padding: 16 }}>
                {T('noResults')}
              </Txt>
            ) : null}
            {commands.map((c, i) => (
              <HoverPressable
                key={c.id}
                accessibilityRole="button"
                onPress={() => runCommand(c)}
                style={({ hovered }) => [styles.row, (hovered || i === picked) && { backgroundColor: t.surfaceAlt }]}
              >
                <ChevronRight size={16} color={t.textFaint} strokeWidth={2} />
                <Txt numberOfLines={1} style={{ flex: 1 }}>{c.label}</Txt>
              </HoverPressable>
            ))}
            {results.map((r, i) => {
              const Icon = r.kind === 'task' ? CheckSquare : CalendarDays;
              return (
                <HoverPressable
                  key={`${r.kind}:${r.id}`}
                  onPress={() => openResult(r)}
                  style={({ hovered }) => [styles.row, (hovered || commands.length + i === picked) && { backgroundColor: t.surfaceAlt }]}
                >
                  <Icon size={16} color={r.color} strokeWidth={2} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt weight="medium" numberOfLines={1}>
                      {r.title}
                    </Txt>
                    <Txt size="xs" color="textMuted" numberOfLines={1}>
                      {r.sub}
                    </Txt>
                  </View>
                  {r.recurring ? <Repeat size={14} color={t.textFaint} strokeWidth={1.75} /> : null}
                </HoverPressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', paddingTop: 80, paddingHorizontal: 16 },
  box: { width: '100%', maxWidth: 620, maxHeight: '100%', borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden', shadowOpacity: 1, shadowRadius: 24 },
  input: { fontFamily: font.regular, fontSize: text.lg, paddingHorizontal: 16, height: 52, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, minHeight: TOUCH ? 44 : undefined },
});
