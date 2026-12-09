import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createContentCache, type KeyValueStore } from '../data/contentCache';
import { createNewsController, type NewsQuery, type NewsSource } from '../data/newsController';
import { REATTACH_INTERVAL_MS, type NewsCategory, type NewsItem } from '../domain/news';

const MIN = 60_000;
const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};
const n = (id: string, publishAt: number, extra: Partial<NewsItem> = {}): NewsItem => ({ id, title: id, summary: '', body: 'b', publishAt, ...extra });
const c = (id: string, order = 1): NewsCategory => ({ id, name: id, image: '', order, active: true });

type Live = { q: NewsQuery; bound: number; data: (s: { items: NewsItem[]; fromCache: boolean }) => void; error: (e: { code?: string }) => void; closed: boolean };

const setup = (opts: { cache?: KeyValueStore } = {}) => {
  const live: Live[] = [];
  let pushCats: (s: { categories: NewsCategory[]; fromCache: boolean }) => void = () => {};
  let catOpen = 0;
  const source: NewsSource = {
    listen(q, bound, data, error) {
      const l: Live = { q, bound, data, error, closed: false };
      live.push(l);
      return () => void (l.closed = true);
    },
    listenCategories(cb) {
      catOpen++;
      pushCats = cb;
      return () => {};
    },
  };
  const now = { t: Date.UTC(2026, 11, 9, 18, 0) };
  const cacheStore = opts.cache ?? store();
  const controller = createNewsController({ source, cache: createContentCache(cacheStore, () => now.t), now: () => now.t, graceMs: 5000 });
  const open = (kind: NewsQuery['kind']) => live.filter((l) => !l.closed && l.q.kind === kind);
  return { controller, now, cacheStore, live, open, pushCats: (s: Parameters<typeof pushCats>[0]) => pushCats(s), catOpen: () => catOpen };
};

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('news controller', () => {
  it('lists recent and pinned together, pinned first, once both have answered', async () => {
    const t = setup();
    await t.controller.start();
    t.open('recent')[0].data({ items: [n('a', t.now.t - 2 * MIN), n('b', t.now.t - 9 * MIN)], fromCache: false });
    expect(t.controller.getState().items).toEqual([]); // pinned not in yet
    t.open('pinned')[0].data({ items: [n('p', t.now.t - 999 * MIN, { pinned: true })], fromCache: false });
    expect(t.controller.getState().items.map((x) => x.id)).toEqual(['p', 'a', 'b']);
    expect(t.controller.getState().sync).toEqual({ fromCache: false, lastSyncedAt: t.now.t });
  });

  it('asks for recent and pinned with a bound five minutes behind the clock', async () => {
    const t = setup();
    await t.controller.start();
    expect(t.live.map((l) => [l.q.kind, l.bound])).toEqual([['recent', t.now.t - 5 * MIN], ['pinned', t.now.t - 5 * MIN]]);
  });

  it('still shows recent news when the pinned query fails', async () => {
    const t = setup();
    await t.controller.start();
    t.open('recent')[0].data({ items: [n('a', 1)], fromCache: false });
    t.open('pinned')[0].error({ code: 'failed-precondition' });
    expect(t.controller.getState().items.map((x) => x.id)).toEqual(['a']);
  });

  it('retries a refused query with an earlier bound, an hour then a day, then gives up', async () => {
    const t = setup();
    await t.controller.start();
    t.open('recent')[0].error({ code: 'permission-denied' });
    t.open('recent')[0].error({ code: 'permission-denied' });
    t.open('recent')[0].error({ code: 'permission-denied' });
    expect(t.live.filter((l) => l.q.kind === 'recent').map((l) => l.bound)).toEqual([
      t.now.t - 5 * MIN,
      t.now.t - 5 * MIN - 60 * MIN,
      t.now.t - 5 * MIN - 24 * 60 * MIN,
    ]);
    expect(t.open('recent')).toHaveLength(0);
  });

  it('keeps the merged list for the next launch, not a cache-only answer', async () => {
    const t = setup();
    await t.controller.start();
    t.open('recent')[0].data({ items: [n('a', 1)], fromCache: true });
    t.open('pinned')[0].data({ items: [], fromCache: true });
    const cold = setup({ cache: t.cacheStore });
    await cold.controller.start();
    expect(cold.controller.getState().items).toEqual([]);

    t.open('recent')[0].data({ items: [n('a', 1)], fromCache: false });
    t.open('pinned')[0].data({ items: [], fromCache: false });
    const warm = setup({ cache: t.cacheStore });
    await warm.controller.start();
    expect(warm.controller.getState().items.map((x) => x.id)).toEqual(['a']);
    expect(warm.controller.getState().sync).toEqual({ fromCache: true, lastSyncedAt: t.now.t });
  });

  it('closes its listeners in the background and reopens them, with a fresh bound, on return', async () => {
    const t = setup();
    await t.controller.start();
    t.controller.pause();
    expect(t.live.every((l) => l.closed)).toBe(true);
    t.now.t += 10 * MIN;
    t.controller.resume();
    expect(t.open('recent')[0].bound).toBe(t.now.t - 5 * MIN);
    expect(t.open('pinned')).toHaveLength(1);
  });

  it('re-attaches every hour so the bound does not go stale, without leaving old listeners open', async () => {
    const t = setup();
    await t.controller.start();
    t.now.t += REATTACH_INTERVAL_MS;
    jest.advanceTimersByTime(REATTACH_INTERVAL_MS);
    expect(t.open('recent')).toHaveLength(1);
    expect(t.open('recent')[0].bound).toBe(t.now.t - 5 * MIN);
    expect(t.live.filter((l) => l.q.kind === 'recent')).toHaveLength(2);
  });

  it('keeps categories, ignoring a cache-only empty answer once it holds some', async () => {
    const t = setup();
    await t.controller.start();
    t.pushCats({ categories: [c('b', 2), c('a', 1)], fromCache: false });
    t.pushCats({ categories: [], fromCache: true });
    expect(t.controller.getState().categories.map((x) => x.id)).toEqual(['a', 'b']);
  });

  describe('a category tab', () => {
    it('has its own listener, bounded, and lets go of it when released', async () => {
      const t = setup();
      await t.controller.start();
      const seen: unknown[] = [];
      const release = t.controller.watchCategory('missions', (s) => seen.push(s));
      const l = t.open('category')[0];
      expect(l.q).toEqual({ kind: 'category', id: 'missions' });
      expect(l.bound).toBe(t.now.t - 5 * MIN);
      l.data({ items: [n('x', 2, { pinned: true }), n('y', 3), n('gone', 1, { expiresAt: 1 })], fromCache: false });
      expect(seen[seen.length - 1]).toEqual({ items: [n('x', 2, { pinned: true }), n('y', 3)], fromCache: false });
      release();
      expect(t.open('category')).toHaveLength(0);
    });

    it('retries a refusal with an earlier bound', async () => {
      const t = setup();
      await t.controller.start();
      t.controller.watchCategory('missions', () => {});
      t.open('category')[0].error({ code: 'permission-denied' });
      expect(t.open('category')[0].bound).toBe(t.now.t - 5 * MIN - 60 * MIN);
    });

    it('is closed with the others in the background and reopened on return', async () => {
      const t = setup();
      await t.controller.start();
      t.controller.watchCategory('missions', () => {});
      t.controller.pause();
      expect(t.open('category')).toHaveLength(0);
      t.controller.resume();
      expect(t.open('category')).toHaveLength(1);
    });
  });
});

describe('news controller lifecycle races', () => {
  it('stop() while start() reads the cache opens no listeners and no interval', async () => {
    const t = setup();
    const started = t.controller.start();
    t.controller.stop();
    await started;
    expect(t.live).toHaveLength(0);
    jest.advanceTimersByTime(REATTACH_INTERVAL_MS * 2);
    expect(t.live).toHaveLength(0);
  });

  it('pause() while start() reads the cache opens no listeners', async () => {
    const t = setup();
    const started = t.controller.start();
    t.controller.pause();
    await started;
    expect(t.live).toHaveLength(0);
    t.controller.resume();
    expect(t.open('recent')).toHaveLength(1);
  });

  it('a pinned failure keeps the cached pinned items', async () => {
    const t = setup();
    await t.controller.start();
    const now = t.now.t;
    t.open('recent')[0].data({ items: [n('r', now - 1000)], fromCache: false });
    t.open('pinned')[0].data({ items: [n('p', now - 2000, { pinned: true })], fromCache: false });
    t.open('pinned')[0].error({ code: 'failed-precondition' });
    const next = setup({ cache: t.cacheStore });
    await next.controller.start();
    expect(next.controller.getState().items.map((i) => i.id)).toEqual(['p', 'r']);
  });

  it('a listener that errors synchronously releases its handle and retries later, not inside the call', async () => {
    const t = setup();
    let released = 0;
    const recentBounds: number[] = [];
    const source: NewsSource = {
      listen(q, bound, _d, onError) {
        if (q.kind === 'recent') {
          recentBounds.push(bound);
          if (recentBounds.length === 1) onError({ code: 'permission-denied' });
        }
        return () => void released++;
      },
      listenCategories: () => () => {},
    };
    const controller = createNewsController({ source, cache: createContentCache(store(), () => t.now.t), now: () => t.now.t, graceMs: 5000 });
    await controller.start();
    expect(recentBounds).toHaveLength(1);
    expect(released).toBeGreaterThanOrEqual(1);
    jest.advanceTimersByTime(1);
    expect(recentBounds).toHaveLength(2);
    controller.stop();
  });
});
