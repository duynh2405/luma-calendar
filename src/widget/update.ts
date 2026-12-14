import type { CalendarEvent, Task } from '@/core/model/types';

/** The home-screen widget exists on Android only (see update.android.ts). */
export function updateWidget(_events: CalendarEvent[], _tasks: Task[]) {}
