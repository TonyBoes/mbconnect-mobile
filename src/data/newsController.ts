// Holds the news list and categories, and runs the listeners behind them. Same shape as alertsController: a plain
// controller over a live source and the content cache, with pause/resume for the app lifecycle.
import type { ContentCache } from './contentCache';
import { mergeNews, newsBound, REATTACH_INTERVAL_MS, sortCategories, type NewsCategory, type NewsItem } from '../domain/news';
import type { SyncState } from '../domain/alerts';

export type NewsQuery = { kind: 'recent' } | { kind: 'pinned' } | { kind: 'category'; id: string };
export interface NewsSnapshot {
  items: NewsItem[];
  /** True when the answer came from the device, not the server. */
  fromCache: boolean;
}
export interface CategoriesSnapshot {
  categories: NewsCategory[];
  fromCache: boolean;
}

/**
 * What the controller needs from the backend. `listen` runs the bounded query (`publishAt <= bound`, newest first,
 * limit NEWS_RECENT_LIMIT or NEWS_PINNED_LIMIT, plus `pinned ==` or `category ==`); the rules refuse anything unbounded.
 * Both return the unsubscribe function.
 */
export interface NewsSource {
  listen(query: NewsQuery, bound: number, onData: (s: NewsSnapshot) => void, onError: (e: { code?: string }) => void): () => void;
  listenCategories(onData: (s: CategoriesSnapshot) => void, onError: (e: { code?: string }) => void): () => void;
}

export interface NewsState {
  /** Pinned first, then newest. Expiry is applied when merged; the hook applies it again as time passes. */
  items: NewsItem[];
  categories: NewsCategory[];
  sync: SyncState;
  /** True once the server has answered or the grace period has run out. */
  graceElapsed: boolean;
}

/** One category's list as a tab shows it. */
export type CategorySnapshot = NewsSnapshot;

const NEWS_KEY = 'news';
const CATEGORIES_KEY = 'newsCategories';
export const NEWS_GRACE_MS = 5000;

export function createNewsController(deps: { source: NewsSource; cache: ContentCache; now?: () => number; graceMs?: number }) {
  const now = deps.now ?? Date.now;
  let state: NewsState = { items: [], categories: [], sync: { fromCache: true, lastSyncedAt: null }, graceElapsed: false };
  const listeners = new Set<() => void>();
  const set = (patch: Partial<NewsState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };

  /** One bounded listener. A permission-denied (phone clock ahead of the server) re-asks with an earlier bound. */
  function listen(query: NewsQuery, onData: (s: NewsSnapshot) => void, onFail: (e: { code?: string }) => void): () => void {
    let unsubscribe: (() => void) | null = null;
    let closed = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const attach = (attempt: number) => {
      const bound = newsBound(now(), attempt)!;
      let attaching = true;
      let early: { code?: string } | null = null;
      const handle = (e: { code?: string }) => {
        if (closed) return;
        if (e.code === 'permission-denied' && newsBound(now(), attempt + 1) !== null) attach(attempt + 1);
        else onFail(e);
      };
      const mine = deps.source.listen(query, bound, onData, (e) => {
        if (attaching) {
          // The source failed before handing back its unsubscribe: remember, and handle it once the handle is ours.
          early = e;
          return;
        }
        unsubscribe?.();
        unsubscribe = null;
        handle(e);
      });
      attaching = false;
      unsubscribe = mine;
      if (early) {
        mine();
        unsubscribe = null;
        const e: { code?: string } = early;
        retryTimer = setTimeout(() => handle(e), 0); // never inside the source's own call
      }
    };
    attach(0);
    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      unsubscribe?.();
    };
  }

  // The listeners that run while the app is in front. Each opens a bounded query, so the whole set is re-opened
  // hourly and on resume: the bound is fixed when a query attaches.
  type Watch = { open(): () => void };
  const watches = new Set<{ w: Watch; close: (() => void) | null }>();
  let timer: ReturnType<typeof setInterval> | null = null;
  let running = false;
  let epoch = 0; // bumped by every halt, so a start() that was waiting on the cache can tell it was stopped

  const openAll = () => {
    for (const entry of watches) {
      entry.close?.();
      entry.close = entry.w.open();
    }
  };
  const closeAll = () => {
    for (const entry of watches) {
      entry.close?.();
      entry.close = null;
    }
  };
  function add(w: Watch): () => void {
    const entry = { w, close: running ? w.open() : null };
    watches.add(entry);
    return () => {
      entry.close?.();
      watches.delete(entry);
    };
  }
  function run() {
    running = true;
    openAll();
    if (timer) clearInterval(timer);
    timer = setInterval(openAll, REATTACH_INTERVAL_MS);
  }
  function halt() {
    epoch++;
    running = false;
    if (timer) clearInterval(timer);
    timer = null;
    closeAll();
  }

  let graceTimer: ReturnType<typeof setTimeout> | null = null;
  let recent: NewsSnapshot | null = null;
  let pinned: NewsSnapshot | null = null;
  let pinnedFailed = false;
  function merge() {
    if (!recent || !pinned) return;
    const items = mergeNews(recent.items, pinned.items, now());
    const fromCache = recent.fromCache || pinned.fromCache;
    if (fromCache) {
      // A cache-only answer (often empty) must not wipe what the server last said.
      set({ sync: { fromCache: true, lastSyncedAt: state.sync.lastSyncedAt }, items: state.sync.lastSyncedAt === null ? items : state.items });
      return;
    }
    // With pinned failing, `items` lacks the pinned stories: keep the cached list that has them.
    if (!pinnedFailed) void deps.cache.set(NEWS_KEY, items);
    if (graceTimer) clearTimeout(graceTimer);
    set({ items, sync: { fromCache: false, lastSyncedAt: now() }, graceElapsed: true });
  }

  add({
    open: () =>
      listen({ kind: 'recent' }, (s) => ((recent = s), merge()), () => {
        // refused or offline: keep what we have
      }),
  });
  add({
    open: () =>
      listen({ kind: 'pinned' }, (s) => ((pinned = s), (pinnedFailed = false), merge()), () => {
        // Pinned needs its own index; if it fails, recent news must still show.
        pinned ??= { items: [], fromCache: false };
        pinnedFailed = true;
        merge();
      }),
  });
  add({
    open: () =>
      deps.source.listenCategories(
        ({ categories, fromCache }) => {
          // Same guard as alerts: a cached empty answer must not wipe categories we hold.
          if (categories.length === 0 && fromCache && state.categories.length > 0) return;
          const sorted = sortCategories(categories);
          if (!fromCache) void deps.cache.set(CATEGORIES_KEY, sorted);
          set({ categories: sorted });
        },
        () => {
          // offline or refused: keep what we have
        },
      ),
  });

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async start() {
      const startedAt = epoch;
      graceTimer = setTimeout(() => set({ graceElapsed: true }), deps.graceMs ?? NEWS_GRACE_MS);
      const [items, categories] = await Promise.all([deps.cache.get<NewsItem[]>(NEWS_KEY), deps.cache.get<NewsCategory[]>(CATEGORIES_KEY)]);
      set({
        ...(items ? { items: mergeNews(items.value, [], now()), sync: { fromCache: true, lastSyncedAt: items.fetchedAt } } : {}),
        ...(categories ? { categories: categories.value } : {}),
      });
      if (epoch !== startedAt || running) return; // stopped or paused (or resumed) while the cache was read
      run();
    },
    /**
     * One category tab's news: its own listener (`category ==`, newest 30), so older stories are not cut off by the
     * main list. Pinned first, expired dropped. Call the result when leaving the tab.
     */
    watchCategory(id: string, onChange: (s: CategorySnapshot) => void): () => void {
      return add({
        open: () =>
          listen(
            { kind: 'category', id },
            (s) => onChange({ items: mergeNews(s.items, [], now()), fromCache: s.fromCache }),
            () => {
              // offline or refused: keep what the tab shows
            },
          ),
      });
    },
    /** App went to the background: stop listening, so no reads are spent while nobody looks. */
    pause: halt,
    /** Provider unmounted. */
    stop() {
      if (graceTimer) clearTimeout(graceTimer);
      halt();
    },
    /** App came back: listen again, with a fresh bound. */
    resume() {
      if (!running) run();
    },
  };
}
