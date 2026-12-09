import { describe, expect, it, jest } from '@jest/globals';

import { CHURCHES_MAX_AGE_MS, createChurchList, type ChurchesSource } from '../data/churchesController';
import { createContentCache, type KeyValueStore } from '../data/contentCache';
import type { Church } from '../domain/churches';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};
const c = (orgId: string, name: string, active = true): Church => ({ orgId, name, city: 'Joplin', active });

const setup = (first: Church[] = [c('2', 'Zion'), c('1', 'Alpha'), c('3', 'Old', false)]) => {
  let t = 5_000_000;
  const now = () => t;
  const cache = createContentCache(store(), now);
  const fetch = jest.fn<ChurchesSource['fetch']>().mockResolvedValue(first);
  const make = () => createChurchList({ source: { fetch }, cache, now });
  return { fetch, make, advance: (ms: number) => void (t += ms) };
};

describe('church list', () => {
  it('reads once and returns active churches sorted by name', async () => {
    const { make, fetch } = setup();
    expect((await make().load()).map((x) => x.orgId)).toEqual(['1', '2']);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reuses the cached list within 24 hours: no second read, even in a new session', async () => {
    const { make, fetch, advance } = setup();
    await make().load();
    advance(CHURCHES_MAX_AGE_MS - 1);
    expect((await make().load()).map((x) => x.orgId)).toEqual(['1', '2']);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reads again once the cached list is 24 hours old', async () => {
    const { make, fetch, advance } = setup();
    await make().load();
    advance(CHURCHES_MAX_AGE_MS);
    await make().load();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('shares one read between simultaneous callers', async () => {
    const { make, fetch } = setup();
    const list = make();
    await Promise.all([list.load(), list.load()]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('falls back to an expired copy when the read fails', async () => {
    const { make, fetch, advance } = setup();
    await make().load();
    advance(CHURCHES_MAX_AGE_MS + 1);
    fetch.mockRejectedValue(new Error('offline'));
    expect((await make().load()).map((x) => x.orgId)).toEqual(['1', '2']);
  });

  it('rejects when the read fails and nothing is saved', async () => {
    const { make, fetch } = setup();
    fetch.mockRejectedValue(new Error('offline'));
    await expect(make().load()).rejects.toThrow('offline');
  });

  it('does not save an empty answer, so the next open reads again', async () => {
    const { make, fetch } = setup([]);
    await make().load().catch(() => undefined);
    await make().load().catch(() => undefined);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
