// Native: Expo's SQLite-backed key-value store (a drop-in for AsyncStorage). The web build uses kvStore.web.ts.
import Storage from 'expo-sqlite/kv-store';

import type { KeyValueStore } from './contentCache';

export const kvStore: KeyValueStore = Storage;
