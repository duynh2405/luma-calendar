/** Commands offered by the Ctrl+K box next to the search results. */
import { router } from 'expo-router';

import type { ViewMode } from '@/core/model/types';
import { todayKey } from '@/core/time/zone';
import { useData } from '@/data/store';
import type { T } from '@/i18n';

import { performUndo } from '../calendar/actions';
import { applySavedView } from '../calendar/SavedViews';
import { useUi } from '../calendar/ui-store';
import { createEventNow, goTo, navItems } from '../shell/nav';

export interface Command {
  id: string;
  label: string;
  run: () => void;
}

const VIEWS: [ViewMode, Parameters<T>[0]][] = [
  ['day', 'viewDay'],
  ['3day', 'view3day'],
  ['week', 'viewWeek'],
  ['month', 'viewMonth'],
  ['agenda', 'viewAgenda'],
  ['timeline', 'viewTimeline'],
];

export function buildCommands(T: T): Command[] {
  const { settings, undoStack, updateSettings } = useData.getState();
  const ui = useUi.getState();
  return [
    { id: 'create', label: T('newEvent'), run: createEventNow },
    ...settings.savedViews.map((v) => ({ id: `saved:${v.id}`, label: `${T('savedViews')}: ${v.name}`, run: () => applySavedView(v) })),
    {
      id: 'today',
      label: T('today'),
      run: () => {
        ui.setCursor(todayKey(settings.timeZone));
        goTo('calendar');
      },
    },
    ...VIEWS.map(([view, key]) => ({
      id: `view:${view}`,
      label: T('cmdView', { name: T(key) }),
      run: () => {
        ui.setView(view);
        goTo('calendar');
      },
    })),
    { id: 'save-view', label: T('saveView'), run: () => ui.setSaveView(true) },
    ...navItems(T).map((n) => ({ id: `go:${n.key}`, label: T('cmdGoTo', { name: n.label }), run: () => goTo(n.key) })),
    { id: 'go:tasks', label: T('cmdGoTo', { name: T('navTasks') }), run: () => goTo('tasks') },
    { id: 'go:trash', label: T('cmdGoTo', { name: T('trash') }), run: () => router.push('/trash') },
    { id: 'converter', label: T('converter'), run: () => ui.setConverter(true) },
    { id: 'theme', label: T('cmdTheme'), run: () => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }) },
    ...(undoStack.length ? [{ id: 'undo', label: T('cmdUndo'), run: performUndo }] : []),
  ];
}
