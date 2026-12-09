import { describe, expect, it } from '@jest/globals';

import { createPassportStore } from '../data/passportStore';
import { PASSPORT_STORAGE_KEY, emptyState } from '../domain/passport';

function memoryKv(seed: Record<string, string> = {}) {
  const map = new Map(Object.entries(seed));
  return {
    map,
    getItem: async (k: string) => map.get(k) ?? null,
    setItem: async (k: string, v: string) => void map.set(k, v),
    removeItem: async (k: string) => void map.delete(k),
  };
}

describe('passport store', () => {
  it('loads a fresh empty state when nothing is saved', async () => {
    expect(await createPassportStore(memoryKv()).load()).toEqual(emptyState());
  });

  it('round-trips a saved state', async () => {
    const kv = memoryKv();
    const store = createPassportStore(kv);
    const state = { ...emptyState(), uid: 'u1' };
    await store.save(state);
    expect(JSON.parse(kv.map.get(PASSPORT_STORAGE_KEY)!)).toEqual(state);
    expect(await store.load()).toEqual(state);
  });

  it('starts fresh for an old (v1), unreadable or foreign blob', async () => {
    for (const raw of [JSON.stringify({ version: 1, uid: 'u' }), 'not json', '"x"', 'null']) {
      expect(await createPassportStore(memoryKv({ [PASSPORT_STORAGE_KEY]: raw })).load()).toEqual(emptyState());
    }
  });

  it('starts fresh when the storage itself throws on read; save failures do not throw', async () => {
    const broken = {
      getItem: async () => { throw new Error('disk'); },
      setItem: async () => { throw new Error('disk'); },
      removeItem: async () => undefined,
    };
    const store = createPassportStore(broken);
    expect(await store.load()).toEqual(emptyState());
    await expect(store.save(emptyState())).resolves.toBeUndefined();
  });

  it('fills fields missing from a v2 blob with defaults', async () => {
    const kv = memoryKv({ [PASSPORT_STORAGE_KEY]: JSON.stringify({ version: 2, uid: 'u9' }) });
    expect(await createPassportStore(kv).load()).toEqual({ ...emptyState(), uid: 'u9' });
  });
});
