// The app's own content cache (the Firebase JS SDK has no disk cache on React Native).
// Stores JSON with the time it was fetched, over any async key-value store; see kvStore.ts for the real ones.
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface Cached<T> {
  value: T;
  /** Epoch ms when the value was fetched from the backend. */
  fetchedAt: number;
}

export interface ContentCache {
  get<T>(key: string): Promise<Cached<T> | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

const PREFIX = 'content.';

export function createContentCache(store: KeyValueStore, now: () => number = Date.now): ContentCache {
  return {
    async get<T>(key: string) {
      try {
        const text = await store.getItem(PREFIX + key);
        if (text === null) return null;
        const parsed = JSON.parse(text) as Partial<Cached<T>> | null;
        if (!parsed || typeof parsed.fetchedAt !== 'number' || !('value' in parsed)) return null;
        return { value: parsed.value as T, fetchedAt: parsed.fetchedAt };
      } catch {
        return null; // unreadable or failing storage is a cache miss, never a crash
      }
    },
    async set<T>(key: string, value: T) {
      try {
        await store.setItem(PREFIX + key, JSON.stringify({ value, fetchedAt: now() }));
      } catch {
        // a cache that can't write just stays cold
      }
    },
    async remove(key: string) {
      try {
        await store.removeItem(PREFIX + key);
      } catch {
        // see above
      }
    },
  };
}
