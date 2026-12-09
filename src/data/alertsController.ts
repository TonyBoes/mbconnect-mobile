// Holds the alerts, the ids the user has seen and how fresh the list is. Same shape as modeController:
// a plain controller over injected storage and a live source, with pause/resume for the app lifecycle.
import type { ContentCache, KeyValueStore } from './contentCache';
import { addSeen, type Alert, type SyncState } from '../domain/alerts';

export interface AlertsSnapshot {
  alerts: Alert[];
  /** True when the answer came from the device, not the server. */
  fromCache: boolean;
}

/** A live feed of the whole `alerts` collection. Returns the unsubscribe function. */
export interface AlertsSource {
  subscribe(onSnapshot: (s: AlertsSnapshot) => void): () => void;
}

export interface AlertsState {
  /** Every alert held, any year; the screen filters by the flags year. */
  alerts: Alert[];
  seen: string[];
  /** False until the stored seen ids have been read, so no badge flashes. */
  seenLoaded: boolean;
  sync: SyncState;
  /** True once the server has answered or the grace period has run out. */
  graceElapsed: boolean;
}

const ALERTS_KEY = 'alerts';
const SEEN_KEY = 'alerts.seen';
export const FRESHNESS_GRACE_MS = 5000;

export function createAlertsController(deps: {
  source: AlertsSource;
  seenStore: KeyValueStore;
  cache: ContentCache;
  now?: () => number;
  graceMs?: number;
}) {
  const now = deps.now ?? Date.now;
  let state: AlertsState = { alerts: [], seen: [], seenLoaded: false, sync: { fromCache: true, lastSyncedAt: null }, graceElapsed: false };
  let unsubscribe: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let epoch = 0; // bumped by pause/stop, so a start() that was waiting on storage can tell
  const listeners = new Set<() => void>();

  function set(patch: Partial<AlertsState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  }
  function open() {
    unsubscribe = deps.source.subscribe(({ alerts, fromCache }) => {
      if (fromCache) {
        // A cache-only answer (often empty) must not wipe what the server last said.
        set({ sync: { fromCache: true, lastSyncedAt: state.sync.lastSyncedAt }, alerts: state.sync.lastSyncedAt === null ? alerts : state.alerts });
        return;
      }
      void deps.cache.set(ALERTS_KEY, alerts);
      if (timer) clearTimeout(timer);
      set({ alerts, sync: { fromCache: false, lastSyncedAt: now() }, graceElapsed: true });
    });
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async start() {
      const startedAt = epoch;
      timer = setTimeout(() => set({ graceElapsed: true }), deps.graceMs ?? FRESHNESS_GRACE_MS);
      let seen: string[] = [];
      try {
        const parsed: unknown = JSON.parse((await deps.seenStore.getItem(SEEN_KEY)) ?? '[]');
        if (Array.isArray(parsed)) seen = parsed.filter((x): x is string => typeof x === 'string');
      } catch {
        // unreadable: start empty rather than fail
      }
      const cached = await deps.cache.get<Alert[]>(ALERTS_KEY);
      set({ seen, seenLoaded: true, ...(cached ? { alerts: cached.value, sync: { fromCache: true, lastSyncedAt: cached.fetchedAt } } : {}) });
      if (epoch !== startedAt || unsubscribe) return; // stopped or paused (or resumed) while storage was read
      open();
    },
    /** Reads every alert in `read` as seen and remembers it. */
    async markSeen(read: Alert[]) {
      const seen = addSeen(state.seen, read);
      if (seen.length === state.seen.length && seen.every((id, i) => id === state.seen[i])) return;
      set({ seen });
      try {
        await deps.seenStore.setItem(SEEN_KEY, JSON.stringify(seen));
      } catch {
        // seen ids just won't survive a restart
      }
    },
    /** App went to the background: stop listening, so no reads are spent while nobody looks. */
    pause() {
      epoch++;
      unsubscribe?.();
      unsubscribe = null;
    },
    /** Provider unmounted: stop listening and drop the timer. */
    stop() {
      epoch++;
      if (timer) clearTimeout(timer);
      unsubscribe?.();
      unsubscribe = null;
    },
    /** App came back: listen again. */
    resume() {
      if (!unsubscribe) open();
    },
  };
}
