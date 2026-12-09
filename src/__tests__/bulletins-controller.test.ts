import { describe, expect, it, jest } from '@jest/globals';

import { BULLETINS_MAX_AGE_MS, createBulletinsController, type BulletinsSource } from '../data/bulletinsController';
import { createContentCache, type KeyValueStore } from '../data/contentCache';
import type { Bulletin } from '../domain/bulletins';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};
const bulletin: Bulletin = { id: 'a', title: 'Tuesday AM', link: 'https://x.test/a.pdf', year: 2026, priority: 1 };

const setup = () => {
  let t = 1_000_000;
  const now = () => t;
  const cache = createContentCache(store(), now);
  const fetch = jest.fn<BulletinsSource['fetch']>().mockResolvedValue([bulletin]);
  return { fetch, make: () => createBulletinsController({ source: { fetch }, cache, now }), advance: (ms: number) => void (t += ms) };
};

describe('bulletins controller', () => {
  it('is checking, then fresh after the first fetch', async () => {
    const { make } = setup();
    const c = make();
    expect(c.getState().freshness).toBe('checking');
    await c.start();
    expect(c.getState().freshness).toBe('fresh');
    expect(c.getState().bulletins).toEqual([bulletin]);
  });

  it('does not fetch again on resume within six hours, and does after', async () => {
    const { make, fetch, advance } = setup();
    const c = make();
    await c.start();
    advance(BULLETINS_MAX_AGE_MS - 1);
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(1);
    advance(1);
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('is unavailable when nothing is saved and the fetch fails', async () => {
    const { make, fetch } = setup();
    fetch.mockRejectedValue(new Error('offline'));
    const c = make();
    await c.start();
    expect(c.getState().freshness).toBe('unavailable');
  });

  it('shows the saved copy as stale when it is old and the fetch fails', async () => {
    const { make, fetch, advance } = setup();
    await make().start();
    advance(BULLETINS_MAX_AGE_MS + 1);
    fetch.mockRejectedValue(new Error('offline'));
    const c = make();
    await c.start();
    expect(c.getState().freshness).toBe('stale');
    expect(c.getState().bulletins).toEqual([bulletin]);
  });

  it('does not let the saved copy overwrite a fresher fetch that finished while it was being read', async () => {
    let release!: (v: { value: unknown; fetchedAt: number }) => void;
    const slow = { get: () => new Promise<never>((resolve) => (release = resolve as never)), set: async () => {}, remove: async () => {} };
    const c = createBulletinsController({ source: { fetch: async () => [bulletin] }, cache: slow });
    const starting = c.start();
    await c.resume(); // the app came back while the saved copy was still loading
    release({ value: [{ ...bulletin, id: 'old' }], fetchedAt: Date.now() + 1000 });
    await starting;
    expect(c.getState().bulletins).toEqual([bulletin]);
  });
});
