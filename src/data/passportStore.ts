// The phone's one saved passport record, over any key-value store (the app's is kvStore.ts; see passportStoreInstance.ts). Fresh v2 only: an older
// or unreadable record is ignored, never migrated.
import { PASSPORT_STORAGE_KEY, parseState, type PassportLocalState } from '../domain/passport';
import type { KeyValueStore } from './contentCache';

export interface PassportStore {
  load(): Promise<PassportLocalState>;
  /** Never throws: a failed write leaves the in-memory state as the truth until the next save. */
  save(state: PassportLocalState): Promise<void>;
}

export function createPassportStore(kv: KeyValueStore): PassportStore {
  return {
    async load() {
      try {
        const raw = await kv.getItem(PASSPORT_STORAGE_KEY);
        return parseState(raw === null ? null : JSON.parse(raw));
      } catch {
        return parseState(null);
      }
    },
    async save(state) {
      try {
        await kv.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // see the interface comment
      }
    },
  };
}
