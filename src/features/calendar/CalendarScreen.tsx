import { ChevronLeft, ChevronRight, Menu, Search } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { ViewMode } from '@/core/model/types';
import { type DayKey, isWeekend, rangeDays, startOfWeek } from '@/core/time/days';
import { todayKey } from '@/core/time/zone';
import { useData } from '@/data/store';
import { formatLongDate, formatMonthYear, useLocale, useT } from '@/i18n';
import { Button, IconButton, Segmented, Txt } from '@/ui/primitives';
import { space, useTheme } from '@/ui/theme';

import { AppShell, useLayout } from '../shell/AppShell';
import { AgendaView } from './AgendaView';
import { PhoneMonth } from './PhoneMonth';
import { MonthView } from './MonthView';
import { TimelineView } from './TimelineView';
import { TimeGridView } from './TimeGridView';
import { useUi } from './ui-store';
import { useOpenLink } from './use-open-link';

export function CalendarScreen() {
  return (
    <AppShell active="calendar">
      <CalendarContent />
    </AppShell>
  );
}

function CalendarContent() {
  const t = useTheme();
  const T = useT();
  const locale = useLocale();
  const { isTablet } = useLayout();
  useOpenLink();
  const settings = useData((s) => s.settings);
  const view = useUi((s) => s.view);
  const cursor = useUi((s) => s.cursor)!;
  const zoom = useUi((s) => s.zoom);
  const ui = useUi.getState();

  const days = useMemo<DayKey[]>(() => {
    if (view === 'day') return [cursor];
    if (view === '3day') return rangeDays(cursor, 3);
    const week = rangeDays(startOfWeek(cursor, settings.weekStart), 7);
    return settings.showWeekends ? week : week.filter((d) => !isWeekend(d));
  }, [cursor, view, settings.weekStart, settings.showWeekends]);

  const title =
    view === 'day' ? formatLongDate(locale, cursor) : formatMonthYear(locale, view === 'week' || view === '3day' ? days[0] : cursor);

  const { width, fontScale } = useWindowDimensions();
  // Phones and narrow tablets (the sidebar takes room): the view switcher gets its own row.
  const viewsBelow = !isTablet || width < 1060;
  const shortTitle = view === 'day'
    ? cursor.slice(8) + '/' + cursor.slice(5, 7)
    : (view === 'week' || view === '3day' ? days[0] : cursor).slice(0, 7).split('-').reverse().join('/');
  const viewOptions: { value: ViewMode; label: string }[] = [
    { value: 'day', label: T('viewDay') },
    { value: '3day', label: T('view3day') },
    { value: 'week', label: T('viewWeek') },
    { value: 'month', label: T('viewMonth') },
    { value: 'agenda', label: T('viewAgenda') },
    { value: 'timeline', label: T('viewTimeline') },
  ];

  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.toolbar, { borderBottomColor: t.border }, !isTablet && { paddingHorizontal: 6, gap: 2 }]}>
        {!isTablet ? <IconButton icon={Menu} title="Menu" onPress={() => ui.setDrawer(true)} /> : null}
        {!isTablet ? <Txt size="md" weight="semibold" accessibilityLabel={title} numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, minWidth: 0 }}>{width / fontScale < 422 ? shortTitle : title}</Txt> : null}
        <Button label={T('today')} size="sm" onPress={() => ui.setCursor(todayKey(settings.timeZone))} />
        <IconButton icon={ChevronLeft} title={`${T('prev')} (K)`} onPress={() => ui.step(-1)} />
        <IconButton icon={ChevronRight} title={`${T('next')} (J)`} onPress={() => ui.step(1)} />
        {isTablet ? <Txt size="xl" weight="semibold" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
          {title}
        </Txt> : null}
        <IconButton icon={Search} title={`${T('search')} (Ctrl+K)`} onPress={() => ui.setSearch(true)} />
        {!viewsBelow ? <Segmented value={view} onChange={ui.setView} options={viewOptions} size="sm" /> : null}
      </View>
      {/* All views stay visible (with large text the row wraps instead of hiding the last ones). */}
      {viewsBelow ? (
        <View style={[styles.mobileViews, { borderBottomColor: t.border }]}>
          <Segmented value={view} onChange={ui.setView} options={viewOptions} size="sm" compact={!isTablet} />
        </View>
      ) : null}
      {view === 'timeline' ? (
        <View style={{ flexDirection: 'row', padding: 6, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: t.border }}>
          <Segmented
            size="sm"
            value={zoom}
            onChange={ui.setZoom}
            options={[{ value: 14, label: T('zoom2w') }, { value: 31, label: T('zoom1m') }, { value: 92, label: T('zoom3m') }]}
          />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        {view === 'month' ? (isTablet ? <MonthView cursor={cursor} /> : <PhoneMonth cursor={cursor} />) : view === 'agenda' ? <AgendaView cursor={cursor} /> : view === 'timeline' ? <TimelineView cursor={cursor} /> : <TimeGridView days={days} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    height: 56,
    paddingHorizontal: space.md,
    borderBottomWidth: 1,
  },
  mobileViews: { paddingHorizontal: space.xs, paddingVertical: 4, alignItems: 'center', borderBottomWidth: 1 },
});
