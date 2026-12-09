// Bulletins change rarely, so they are fetched once and kept with a timestamp: no live listener. They are fetched
// again only when older than BULLETINS_MAX_AGE_MS, checked at launch and whenever the app comes back.
import type { Freshness } from '../domain/alerts';
import type { Bulletin } from '../domain/bulletins';
import type { ContentCache } from './contentCache';

/** How long fetched bulletins are trusted before the next fetch. */
export const BULLETINS_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const KEY = 'bulletins';

export interface BulletinsSource {
  /** One read of every bulletin (the app filters by year). Rejects when offline or refused. */
  fetch(): Promise<Bulletin[]>;
}

export interface BulletinsState {
  bulletins: Bulletin[];
  /** Epoch ms of the last successful fetch; null when none is known. */
  fetchedAt: number | null;
  /** 'fresh' = fetched within the max age; 'stale' = saved copy, last fetch too old; 'unavailable' = nothing to show and the fetch failed. */
  freshness: Freshness;
}

export function createBulletinsController(deps: { source: BulletinsSource; cache: ContentCache; now?: () => number }) {
  const now = deps.now ?? Date.now;
  let bulletins: Bulletin[] = [];
  let fetchedAt: number | null = null;
  let failed = false;
  const compute = (): BulletinsState => ({
    bulletins,
    fetchedAt,
    freshness: fetchedAt !== null ? (now() - fetchedAt < BULLETINS_MAX_AGE_MS ? 'fresh' : 'stale') : failed ? 'unavailable' : 'checking',
  });
  let state = compute();
  const listeners = new Set<() => void>();
  const publish = () => {
    state = compute();
    listeners.forEach((l) => l());
  };
  const stale = () => fetchedAt === null || now() - fetchedAt >= BULLETINS_MAX_AGE_MS;
  let inFlight: Promise<void> | null = null;

  async function refresh(): Promise<void> {
    try {
      bulletins = await deps.source.fetch();
      fetchedAt = now();
      failed = false;
      publish();
      await deps.cache.set(KEY, bulletins);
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
      const cached = await deps.cache.get<Bulletin[]>(KEY);
      if (cached && fetchedAt === null) { // a fetch that already finished is fresher than the saved copy
        bulletins = cached.value;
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
