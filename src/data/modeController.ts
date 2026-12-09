// Decides meeting vs year-round Home, as mbc-app's AppModeService does: from the first flags answer after launch
// (the cache when offline) and again on resume; other flag changes never flip the interface under the user.
import type { ContentCache } from './contentCache';
import { initFlags, type Flags } from './flags';
import { isMeetingSeason, modeFor, type AppMode } from '../domain/appMode';

/** A live feed of server-confirmed flags. Returns the unsubscribe function. */
export interface FlagsSource {
  subscribe(onFlags: (flags: Flags) => void): () => void;
}

export interface ModeState {
  /** False until the cache has been read; Home waits for it so it never flashes the wrong mode. */
  ready: boolean;
  mode: AppMode;
  flags: Flags;
  /** The Annual Meeting menu item: follows the season, not the override. */
  meetingMenuAvailable: boolean;
}

const CACHE_KEY = 'flags';

export function createModeController(deps: { cache: ContentCache; source: FlagsSource; now?: () => Date }) {
  const now = deps.now ?? (() => new Date());
  let latest: Flags = initFlags;
  let awaitingFirstAnswer = true;
  let unsubscribe: (() => void) | null = null;
  let epoch = 0; // bumped by pause, so a start() that was waiting on the cache can tell
  let state: ModeState = snapshot(false);
  const listeners = new Set<() => void>();

  function snapshot(ready: boolean): ModeState {
    const t = now();
    return { ready, mode: modeFor(latest, t), flags: latest, meetingMenuAvailable: isMeetingSeason(t) };
  }
  function evaluate() {
    state = snapshot(true);
    listeners.forEach((l) => l());
  }
  function open() {
    awaitingFirstAnswer = true;
    unsubscribe = deps.source.subscribe((flags) => {
      latest = flags;
      void deps.cache.set(CACHE_KEY, flags);
      if (awaitingFirstAnswer) {
        awaitingFirstAnswer = false;
        evaluate();
      }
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
      const cached = await deps.cache.get<Flags>(CACHE_KEY);
      if (cached) latest = cached.value;
      evaluate();
      if (epoch !== startedAt || unsubscribe) return; // paused (or resumed) while the cache was read
      open();
    },
    /** App went to the background: stop listening, so no reads are spent while nobody looks. */
    pause() {
      epoch++;
      unsubscribe?.();
      unsubscribe = null;
    },
    /** App came back: decide again from the newest flags and the date now, and listen for a fresh answer. */
    resume() {
      if (unsubscribe) return;
      evaluate();
      open();
    },
  };
}
