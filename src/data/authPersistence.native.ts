// Native: the saved sign-in lives in the same SQLite key-value store as the content cache. `getReactNativePersistence`
// is only exported from firebase's react-native build, which Metro picks; web uses authPersistence.ts.
import type { FirebaseApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';

import { kvStore } from './kvStore';

export const createAuth = (app: FirebaseApp): Auth => initializeAuth(app, { persistence: getReactNativePersistence(kvStore) });
