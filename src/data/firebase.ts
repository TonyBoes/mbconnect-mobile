import Constants from 'expo-constants';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

import { FIRESTORE_EMULATOR_PORT, firebaseSetup } from './firebaseConfig';

let db: Firestore | null = null;

/** The app's Firestore, created on first use. Development only: it connects to the emulator. */
export function getDb(): Firestore {
  if (!db) {
    const setup = firebaseSetup({ dev: __DEV__, platform: Platform.OS, hostUri: Constants.expoConfig?.hostUri });
    const app: FirebaseApp = initializeApp(setup.options);
    db = getFirestore(app);
    connectFirestoreEmulator(db, setup.emulatorHost, FIRESTORE_EMULATOR_PORT);
  }
  return db;
}
