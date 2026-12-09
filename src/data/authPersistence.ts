// Web: the browser's own persistence (IndexedDB), which getAuth picks by default. Native uses authPersistence.native.ts.
import type { FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';

export const createAuth = (app: FirebaseApp): Auth => getAuth(app);
