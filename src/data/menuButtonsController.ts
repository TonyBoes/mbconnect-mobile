// Home menu buttons change rarely, so they are fetched once and kept with a timestamp: no live listener. They are
// fetched again only when older than MENU_BUTTONS_MAX_AGE_MS, checked at launch and whenever the app comes back.
import type { MenuButton } from '../domain/menuButtons';
import type { ContentCache } from './contentCache';

/** How long fetched buttons are trusted before the next fetch. */
export const MENU_BUTTONS_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const KEY = 'menuButtons';

export interface MenuButtonsSource {
  /** One read of every menu button (the app filters and sorts). Rejects when offline or refused. */
  fetch(): Promise<MenuButton[]>;
}

export interface MenuButtonsState {
  buttons: MenuButton[];
  /** Epoch ms of the last successful fetch; null when none is known. */
  fetchedAt: number | null;
}

export function createMenuButtonsController(deps: { source: MenuButtonsSource; cache: ContentCache; now?: () => number }) {
  const now = deps.now ?? Date.now;
  let state: MenuButtonsState = { buttons: [], fetchedAt: null };
  const listeners = new Set<() => void>();
  const set = (next: MenuButtonsState) => {
    state = next;
    listeners.forEach((l) => l());
  };
  const stale = () => state.fetchedAt === null || now() - state.fetchedAt >= MENU_BUTTONS_MAX_AGE_MS;
  let inFlight: Promise<void> | null = null;

  async function refresh(): Promise<void> {
    try {
      const buttons = await deps.source.fetch();
      set({ buttons, fetchedAt: now() });
      await deps.cache.set(KEY, buttons);
    } catch {
      // offline or refused: keep what we have; the next resume tries again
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
      const cached = await deps.cache.get<MenuButton[]>(KEY);
      if (cached && state.fetchedAt === null) set({ buttons: cached.value, fetchedAt: cached.fetchedAt });
      await refreshIfStale();
    },
    /** App came back: fetch again only when the saved copy is past its max age. */
    resume: refreshIfStale,
    pause() {},
  };
}
