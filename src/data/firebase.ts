import Constants from 'expo-constants';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, setLogLevel, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

import { createAuth } from './authPersistence';
import { AUTH_EMULATOR_PORT, FIRESTORE_EMULATOR_PORT, firebaseSetup, type FirebaseSetup } from './firebaseConfig';

let app: FirebaseApp | null = null;
let setup: FirebaseSetup | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

function getApp(): { app: FirebaseApp; setup: FirebaseSetup } {
  if (!app || !setup) {
    setup = firebaseSetup({
      dev: __DEV__,
      platform: Platform.OS,
      hostUri: Constants.expoConfig?.hostUri,
      pageHost: typeof window !== 'undefined' ? window.location?.hostname : undefined,
    });
    app = initializeApp(setup.options);
  }
  return { app, setup };
}

/** The app's Firestore, created on first use. Development only: it connects to the emulator. */
export function getDb(): Firestore {
  if (!db) {
    // Firestore logs console.error for every offline retry (a red toast in development). Expected offline errors are
    // not faults, so its own log is off; listeners report real failures through reportFirestoreError (diagnostics.ts).
    setLogLevel('silent');
    const shared = getApp();
    db = getFirestore(shared.app);
    connectFirestoreEmulator(db, shared.setup.emulatorHost, FIRESTORE_EMULATOR_PORT);
  }
  return db;
}

/** The app's Auth, created on first use (saved sign-in kept on the device). Development only: Auth emulator. */
export function getAppAuth(): Auth {
  if (!auth) {
    const shared = getApp();
    auth = createAuth(shared.app);
    connectAuthEmulator(auth, `http://${shared.setup.emulatorHost}:${AUTH_EMULATOR_PORT}`, { disableWarnings: true });
  }
  return auth;
}
