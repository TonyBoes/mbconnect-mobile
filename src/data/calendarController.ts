// Calendar events change rarely, so they are fetched once and kept with a timestamp: no live listener. They are fetched
// again only when older than CALENDAR_MAX_AGE_MS, checked at launch and whenever the app comes back.
import type { Freshness } from '../domain/alerts';
import type { CalendarEvent } from '../domain/calendar';
import type { ContentCache } from './contentCache';

/** How long fetched events are trusted before the next fetch. */
export const CALENDAR_MAX_AGE_MS = 60 * 60 * 1000;
const KEY = 'calendar';

export interface CalendarSource {
  /** One read of the active events that end within the window (start ascending is not promised). Rejects when offline or refused. */
  fetch(): Promise<CalendarEvent[]>;
}

export interface CalendarState {
  events: CalendarEvent[];
  /** Epoch ms of the last successful fetch; null when none is known. */
  fetchedAt: number | null;
  /** 'fresh' = fetched within the max age; 'stale' = saved copy, last fetch too old; 'unavailable' = nothing to show and the fetch failed. */
  freshness: Freshness;
}

export function createCalendarController(deps: { source: CalendarSource; cache: ContentCache; now?: () => number }) {
  const now = deps.now ?? Date.now;
  let events: CalendarEvent[] = [];
  let fetchedAt: number | null = null;
  let failed = false;
  const compute = (): CalendarState => ({
    events,
    fetchedAt,
    freshness: fetchedAt !== null ? (now() - fetchedAt < CALENDAR_MAX_AGE_MS ? 'fresh' : 'stale') : failed ? 'unavailable' : 'checking',
  });
  let state = compute();
  const listeners = new Set<() => void>();
  const publish = () => {
    state = compute();
    listeners.forEach((l) => l());
  };
  const stale = () => fetchedAt === null || now() - fetchedAt >= CALENDAR_MAX_AGE_MS;
  let inFlight: Promise<void> | null = null;

  async function refresh(): Promise<void> {
    try {
      events = await deps.source.fetch();
      fetchedAt = now();
      failed = false;
      publish();
      await deps.cache.set(KEY, events);
    } catch {
      failed = true; // offline or refused: keep what we have; the next resume tries again
      publish();
    }
  }
  const refreshIfStale = () => {
    if (!stale()) return Promise.resolve();
    inFlight ??= refresh().finally(() => (inFlight = null));
    return inFlight;
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async start() {
      const cached = await deps.cache.get<CalendarEvent[]>(KEY);
      if (cached) {
        events = cached.value;
        fetchedAt = cached.fetchedAt;
        publish();
      }
      await refreshIfStale();
    },
    /** App came back: fetch again only when the saved copy is past its max age. */
    resume: refreshIfStale,
    pause() {},
  };
}
