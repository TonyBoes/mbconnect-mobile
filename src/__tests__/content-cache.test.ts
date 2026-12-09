import { describe, expect, it } from '@jest/globals';

import { createContentCache, type KeyValueStore } from '../data/contentCache';

function memoryStore(): KeyValueStore & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return {
    raw,
    getItem: async (k) => raw.get(k) ?? null,
    setItem: async (k, v) => void raw.set(k, v),
    removeItem: async (k) => void raw.delete(k),
  };
}

describe('content cache', () => {
  it('returns null for a key never stored', async () => {
    expect(await createContentCache(memoryStore()).get('flags')).toBeNull();
  });

  it('stores JSON with the time it was fetched', async () => {
    const cache = createContentCache(memoryStore(), () => 1_700_000_000_000);
    await cache.set('flags', { appMode: 'meeting', year: 2026 });
    expect(await cache.get('flags')).toEqual({ value: { appMode: 'meeting', year: 2026 }, fetchedAt: 1_700_000_000_000 });
  });

  it('overwrites an earlier value and its time', async () => {
    let t = 1000;
    const cache = createContentCache(memoryStore(), () => t);
    await cache.set('flags', { n: 1 });
    t = 2000;
    await cache.set('flags', { n: 2 });
    expect(await cache.get('flags')).toEqual({ value: { n: 2 }, fetchedAt: 2000 });
  });

  it('removes a key', async () => {
    const cache = createContentCache(memoryStore());
    await cache.set('flags', { n: 1 });
    await cache.remove('flags');
    expect(await cache.get('flags')).toBeNull();
  });

  it('treats unreadable stored text as a miss', async () => {
    const store = memoryStore();
    store.raw.set('content.flags', '{not json');
    expect(await createContentCache(store).get('flags')).toBeNull();
    store.raw.set('content.flags', '{"value":1}'); // no fetchedAt
    expect(await createContentCache(store).get('flags')).toBeNull();
  });

  it('survives a store that throws', async () => {
    const broken: KeyValueStore = {
      getItem: async () => { throw new Error('disk'); },
      setItem: async () => { throw new Error('disk'); },
      removeItem: async () => { throw new Error('disk'); },
    };
    const cache = createContentCache(broken);
    expect(await cache.get('flags')).toBeNull();
    await expect(cache.set('flags', 1)).resolves.toBeUndefined();
  });
});
