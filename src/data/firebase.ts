import Constants from 'expo-constants';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, disableNetwork, getFirestore, setLogLevel, type Firestore } from 'firebase/firestore';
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
      // Expo inlines EXPO_PUBLIC_* only when written out in full like this.
      release: {
        apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
        appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
        storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
      },
    });
    app = initializeApp(setup.options);
  }
  return { app, setup };
}

/** False in a release build without its Firebase values: the UI says so, and every read fails as "offline". */
export function isFirebaseConfigured(): boolean {
  return getApp().setup.configured;
}

/** The app's Firestore, created on first use. Development: the emulator. Not configured: kept offline, so reads fail as unavailable. */
export function getDb(): Firestore {
  if (!db) {
    // Firestore logs console.error for every offline retry (a red toast in development). Expected offline errors are
    // not faults, so its own log is off; listeners report real failures through reportFirestoreError (diagnostics.ts).
    setLogLevel('silent');
    const shared = getApp();
    db = getFirestore(shared.app);
    if (shared.setup.emulatorHost) connectFirestoreEmulator(db, shared.setup.emulatorHost, FIRESTORE_EMULATOR_PORT);
    if (!shared.setup.configured) disableNetwork(db).catch(() => {}); // already offline; a failure here changes nothing
  }
  return db;
}

/** The app's Auth, created on first use (saved sign-in kept on the device). Development: Auth emulator. */
export function getAppAuth(): Auth {
  if (!auth) {
    const shared = getApp();
    auth = createAuth(shared.app);
    if (shared.setup.emulatorHost) connectAuthEmulator(auth, `http://${shared.setup.emulatorHost}:${AUTH_EMULATOR_PORT}`, { disableWarnings: true });
  }
  return auth;
}
