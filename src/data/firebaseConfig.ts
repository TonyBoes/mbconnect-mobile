// Firebase setup. Development only: the `demo-mbc` project against the local emulators.
// The production config is out of scope until the backend is decided, so anything else throws.
import type { FirebaseOptions } from 'firebase/app';

export const FIRESTORE_EMULATOR_PORT = 8349;
export const AUTH_EMULATOR_PORT = 8350;
const LOOPBACK = '127.0.0.1';

export interface FirebaseSetup {
  options: FirebaseOptions;
  emulatorHost: string;
}

/**
 * Web: the emulator is on 127.0.0.1. Native (Expo Go): the dev server's host from `expo-constants` `hostUri`
 * ("host:port"), so a phone reaches the emulator through the same address it reaches Metro; 127.0.0.1 if unknown.
 */
export function firebaseSetup(env: { dev: boolean; platform: string; hostUri: string | undefined }): FirebaseSetup {
  if (!env.dev) {
    throw new Error('No production Firebase config yet: the backend is undecided, so the app only runs in development.');
  }
  const host = env.platform === 'web' ? undefined : env.hostUri?.split(':')[0];
  return { options: { projectId: 'demo-mbc', apiKey: 'demo-key' }, emulatorHost: host || LOOPBACK };
}
