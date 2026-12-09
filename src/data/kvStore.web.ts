// Web: localStorage. expo-sqlite on web needs wasm plus COOP/COEP headers from whatever serves the build, and
// hosting is undecided; web is the agent's test path, so the cache stays simple here.
import type { KeyValueStore } from './contentCache';

export const kvStore: KeyValueStore = {
  getItem: async (key) => globalThis.localStorage?.getItem(key) ?? null,
  setItem: async (key, value) => globalThis.localStorage?.setItem(key, value),
  removeItem: async (key) => globalThis.localStorage?.removeItem(key),
};
