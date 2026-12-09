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
 * Web: the host the page was loaded from (`pageHost`), so a browser on another machine reaches the emulator through
 * the same address it reached the web build (a page from 100.83.0.115 calling 127.0.0.1 is refused as a CORS error).
 * Native (Expo Go): the dev server's host from `expo-constants` `hostUri` ("host:port"), so a phone reaches the
 * emulator through the same address it reaches Metro. 127.0.0.1 when unknown.
 */
export function firebaseSetup(env: { dev: boolean; platform: string; hostUri: string | undefined; pageHost?: string }): FirebaseSetup {
  if (!env.dev) {
    throw new Error('No production Firebase config yet: the backend is undecided, so the app only runs in development.');
  }
  const host = env.platform === 'web' ? env.pageHost : env.hostUri?.split(':')[0];
  return { options: { projectId: 'demo-mbc', apiKey: 'demo-key' }, emulatorHost: host || LOOPBACK };
}
