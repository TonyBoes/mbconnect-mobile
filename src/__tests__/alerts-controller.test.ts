import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createAlertsController, type AlertsSnapshot, type AlertsSource } from '../data/alertsController';
import { createContentCache, type KeyValueStore } from '../data/contentCache';
import type { Alert } from '../domain/alerts';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
};
const a = (id: string | undefined, priority = 1): Alert => ({ id, title: `t${id}`, content: '', priority, year: 2026 });

const setup = (opts: { seen?: KeyValueStore; cache?: KeyValueStore } = {}) => {
  let push: (s: AlertsSnapshot) => void = () => {};
  let opened = 0;
  let closed = 0;
  const source: AlertsSource = {
    subscribe(cb) {
      opened++;
      push = cb;
      return () => void closed++;
    },
  };
  const seenStore = opts.seen ?? store();
  const cacheStore = opts.cache ?? store();
  const now = { t: 1000 };
  const controller = createAlertsController({ source, seenStore, cache: createContentCache(cacheStore, () => now.t), now: () => now.t, graceMs: 5000 });
  return { controller, seenStore, cacheStore, now, send: (s: AlertsSnapshot) => push(s), count: () => ({ opened, closed }) };
};

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('alerts controller', () => {
  it('holds a server answer as fresh, and keeps it for next launch', async () => {
    const t = setup();
    await t.controller.start();
    t.send({ alerts: [a('1')], fromCache: false });
    expect(t.controller.getState().alerts).toEqual([a('1')]);
    expect(t.controller.getState().sync).toEqual({ fromCache: false, lastSyncedAt: 1000 });

    const next = setup({ cache: t.cacheStore });
    await next.controller.start();
    expect(next.controller.getState().alerts).toEqual([a('1')]);
    expect(next.controller.getState().sync).toEqual({ fromCache: true, lastSyncedAt: 1000 });
  });

  it('does not store a cache-only answer as if the server had said it', async () => {
    const t = setup();
    await t.controller.start();
    t.send({ alerts: [a('1')], fromCache: true });
    const next = setup({ cache: t.cacheStore });
    await next.controller.start();
    expect(next.controller.getState().alerts).toEqual([]);
  });

  it('a cache-only answer never wipes alerts held from a server answer', async () => {
    const t = setup();
    await t.controller.start();
    t.send({ alerts: [a('1')], fromCache: false });
    t.send({ alerts: [], fromCache: true });
    expect(t.controller.getState().alerts).toEqual([a('1')]);
    expect(t.controller.getState().sync.fromCache).toBe(true);
    t.send({ alerts: [], fromCache: false });
    expect(t.controller.getState().alerts).toEqual([]);
  });

  it('marks alerts seen, remembers across launches and caps at 500', async () => {
    const t = setup();
    await t.controller.start();
    await t.controller.markSeen([a('1'), a(undefined)]);
    expect(t.controller.getState().seen).toEqual(['1']);

    const next = setup({ seen: t.seenStore });
    await next.controller.start();
    expect(next.controller.getState().seen).toEqual(['1']);
    expect(next.controller.getState().seenLoaded).toBe(true);

    await next.controller.markSeen(Array.from({ length: 600 }, (_, i) => a(`n${i}`)));
    expect(next.controller.getState().seen).toHaveLength(500);
  });

  it('starts empty when the stored seen list is unreadable', async () => {
    const seen = store();
    await seen.setItem('alerts.seen', '{not json');
    const t = setup({ seen });
    await t.controller.start();
    expect(t.controller.getState().seen).toEqual([]);
    expect(t.controller.getState().seenLoaded).toBe(true);
  });

  it('waits out the grace period before an empty never-synced cache counts as unavailable', async () => {
    const t = setup();
    await t.controller.start();
    expect(t.controller.getState().graceElapsed).toBe(false);
    jest.advanceTimersByTime(5000);
    expect(t.controller.getState().graceElapsed).toBe(true);
  });

  it('a server answer ends the grace period at once', async () => {
    const t = setup();
    await t.controller.start();
    t.send({ alerts: [], fromCache: false });
    expect(t.controller.getState().graceElapsed).toBe(true);
  });

  it('pause closes the listener and resume reopens it, once each', async () => {
    const t = setup();
    await t.controller.start();
    expect(t.count()).toEqual({ opened: 1, closed: 0 });
    t.controller.pause();
    t.controller.pause();
    expect(t.count()).toEqual({ opened: 1, closed: 1 });
    t.controller.resume();
    t.controller.resume();
    expect(t.count()).toEqual({ opened: 2, closed: 1 });
  });
});

describe('alerts controller lifecycle races', () => {
  it('stop() while start() reads storage opens no listener', async () => {
    const t = setup();
    const started = t.controller.start();
    t.controller.stop();
    await started;
    expect(t.count().opened).toBe(0);
  });

  it('pause() while start() reads storage opens no listener; resume opens one', async () => {
    const t = setup();
    const started = t.controller.start();
    t.controller.pause();
    await started;
    expect(t.count().opened).toBe(0);
    t.controller.resume();
    expect(t.count().opened).toBe(1);
  });
});
