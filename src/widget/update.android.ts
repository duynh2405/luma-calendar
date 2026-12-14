/** Sends the coming items to the home-screen widget. Called with every reminder replan (data change, every 10 minutes). */
import { widgetItems } from '@/core/widget/items';
import type { CalendarEvent, Task } from '@/core/model/types';
import { eventColor, taskColor, useData } from '@/data/store';
import { translate } from '@/i18n';

import UpcomingWidget from './UpcomingWidget';

let last = '';

export function updateWidget(events: CalendarEvent[], tasks: Task[]) {
  const { calendars, settings } = useData.getState();
  const props = {
    title: translate(settings.locale, 'navUpcoming'),
    empty: translate(settings.locale, 'widgetEmpty'),
    items: widgetItems({
      events,
      tasks,
      tz: settings.timeZone,
      nowMs: Date.now(),
      locale: settings.locale,
      timeFormat: settings.timeFormat,
      colorOf: (item) => ('status' in item ? taskColor(item, calendars) : eventColor(item, calendars)),
    }),
  };
  const key = JSON.stringify(props);
  if (key === last) return;
  UpcomingWidget.updateSnapshot(props);
  last = key;
}
