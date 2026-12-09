import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import type { Freshness } from '../domain/alerts';
import type { CalendarEvent } from '../domain/calendar';
import { bindToAppState } from './appLifecycle';
import { contentCache } from './cache';
import { createCalendarController, type CalendarSource } from './calendarController';
import { firestoreCalendarSource } from './calendarSource';
import type { ContentCache } from './contentCache';

type Controller = ReturnType<typeof createCalendarController>;
const Context = createContext<Controller | null>(null);

/** Loads the calendar once (cache first, fetch when stale) and re-checks on resume. */
export function CalendarProvider({ children, source = firestoreCalendarSource, cache = contentCache }: { children: React.ReactNode; source?: CalendarSource; cache?: ContentCache }) {
  const [controller] = useState(() => createCalendarController({ source, cache }));
  useEffect(() => {
    void controller.start();
    return bindToAppState(controller);
  }, [controller]);
  return <Context.Provider value={controller}>{children}</Context.Provider>;
}

export interface CalendarView {
  /** Start ascending. */
  events: CalendarEvent[];
  freshness: Freshness;
  syncedAt: number | null;
}

export function useCalendar(): CalendarView {
  const controller = useContext(Context);
  if (!controller) throw new Error('useCalendar needs a CalendarProvider');
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return useMemo(() => ({ events: state.events, freshness: state.freshness, syncedAt: state.fetchedAt }), [state]);
}
