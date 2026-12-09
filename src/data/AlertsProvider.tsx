import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { countUnread, freshnessOf, listedAlerts, type Alert, type Freshness } from '../domain/alerts';
import { useAppMode } from './AppModeProvider';
import { createAlertsController, type AlertsSource } from './alertsController';
import { firestoreAlertsSource } from './alertsSource';
import { bindToAppState } from './appLifecycle';
import { contentCache } from './cache';
import type { ContentCache, KeyValueStore } from './contentCache';
import { initFlags } from './flags';
import { kvStore } from './kvStore';

type Controller = ReturnType<typeof createAlertsController>;
const AlertsContext = createContext<Controller | null>(null);

/** Starts the alerts controller once; its listener closes whenever the app is not in the foreground. Needs AppModeProvider (the year). */
export function AlertsProvider({
  children,
  source = firestoreAlertsSource,
  seenStore = kvStore,
  cache = contentCache,
}: {
  children: React.ReactNode;
  source?: AlertsSource;
  seenStore?: KeyValueStore;
  cache?: ContentCache;
}) {
  const [controller] = useState(() => createAlertsController({ source, seenStore, cache }));
  useEffect(() => {
    void controller.start();
    const release = bindToAppState(controller);
    return () => {
      release();
      controller.stop();
    };
  }, [controller]);
  return <AlertsContext.Provider value={controller}>{children}</AlertsContext.Provider>;
}

export interface AlertsView {
  /** This year's alerts, by priority. */
  listed: Alert[];
  unread: number;
  freshness: Freshness;
  syncedAt: number | null;
  /** Reads everything listed right now. */
  markAllRead: () => void;
}

export function useAlerts(): AlertsView {
  const controller = useContext(AlertsContext);
  if (!controller) throw new Error('useAlerts needs an AlertsProvider');
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const { ready, flags } = useAppMode();
  const year = flags.year ?? initFlags.year!;
  return useMemo(() => {
    const listed = listedAlerts(state.alerts, year);
    const result = freshnessOf(state.sync, listed.length > 0);
    const waiting = !ready || !state.seenLoaded || (result === 'unavailable' && !state.graceElapsed);
    return {
      listed,
      unread: ready && state.seenLoaded ? countUnread(listed, new Set(state.seen)) : 0,
      freshness: waiting ? 'checking' : result,
      syncedAt: state.sync.lastSyncedAt,
      markAllRead: () => void controller.markSeen(listed),
    };
  }, [state, year, ready, controller]);
}
