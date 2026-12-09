// Firebase setup. Development: the `demo-mbc` project against the local emulators.
// Release: the project's own values from the build's environment (EXPO_PUBLIC_FIREBASE_*); never the emulators.
// Without them the app is "not configured" (see firebase.ts), not crashed.
import type { FirebaseOptions } from 'firebase/app';

export const FIRESTORE_EMULATOR_PORT = 8349;
export const AUTH_EMULATOR_PORT = 8350;
const LOOPBACK = '127.0.0.1';

export interface FirebaseSetup {
  options: FirebaseOptions;
  /** The emulator's host, or null when no emulator is used (release). */
  emulatorHost: string | null;
  /** False in a release build that lacks its Firebase values. */
  configured: boolean;
}

export type ReleaseValues = Partial<Record<'apiKey' | 'authDomain' | 'projectId' | 'appId' | 'storageBucket' | 'messagingSenderId' | 'measurementId', string | undefined>>;
const REQUIRED = ['apiKey', 'authDomain', 'projectId', 'appId'] as const;

/**
 * Web: the host the page was loaded from (`pageHost`), so a browser on another machine reaches the emulator through
 * the same address it reached the web build (a page from 100.83.0.115 calling 127.0.0.1 is refused as a CORS error).
 * Native (Expo Go): the dev server's host from `expo-constants` `hostUri` ("host:port"), so a phone reaches the
 * emulator through the same address it reaches Metro. 127.0.0.1 when unknown.
 */
export function firebaseSetup(env: { dev: boolean; platform: string; hostUri: string | undefined; pageHost?: string; release?: ReleaseValues }): FirebaseSetup {
  if (!env.dev) {
    const v = env.release ?? {};
    if (!REQUIRED.every((k) => v[k])) {
      // Placeholder options keep the SDK objects constructible; firebase.ts keeps them offline.
      return { options: { projectId: 'not-configured', apiKey: 'not-configured' }, emulatorHost: null, configured: false };
    }
    const options: FirebaseOptions = {};
    for (const [k, val] of Object.entries(v)) if (val) (options as Record<string, string>)[k] = val;
    return { options, emulatorHost: null, configured: true };
  }
  const host = env.platform === 'web' ? env.pageHost : env.hostUri?.split(':')[0];
  return { options: { projectId: 'demo-mbc', apiKey: 'demo-key' }, emulatorHost: host || LOOPBACK, configured: true };
}
