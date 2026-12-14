/**
 * Links into the calendar (widget, shortcuts): /calendar?day=2026-12-16, ?event=<id or id@day>&day=…, ?task=<id>, ?new=1.
 * On Android the same link is lumacalendar://calendar?…
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { expandEvents } from '@/core/recurrence/expand';
import { useData } from '@/data/store';
import { translate } from '@/i18n';

import { createEventNow } from '../shell/nav';
import { useUi } from './ui-store';

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function useOpenLink() {
  const params = useLocalSearchParams<{ day?: string; event?: string; task?: string; new?: string }>();
  const { day, event, task, new: create } = params;
  useEffect(() => {
    if (!day && !event && !task && !create) return;
    const ui = useUi.getState();
    const { events, tasks, settings } = useData.getState();
    const onDay = day && DAY.test(day) ? day : null;
    if (onDay) ui.setCursor(onDay);

    let found = true;
    if (event) {
      const id = event.split('@')[0];
      const master = events[id];
      if (master && !master.deletedAt) {
        const family = Object.values(events).filter((e) => !e.deletedAt && (e.id === id || e.recurrenceMasterId === id));
        const instance = onDay ? expandEvents(family, onDay, onDay, settings.timeZone).find((i) => i.instanceKey === event) : undefined;
        ui.openEditor({ mode: 'edit', id, instance });
      } else found = false;
    } else if (task) {
      if (tasks[task] && !tasks[task].deletedAt) ui.openTask(task);
      else found = false;
    } else if (create) createEventNow();
    if (!found) ui.showToast(translate(settings.locale, 'linkNotFound'));

    // Clear the link so going back or reloading does not open it again.
    router.setParams({ day: undefined, event: undefined, task: undefined, new: undefined });
  }, [day, event, task, create]);
}
