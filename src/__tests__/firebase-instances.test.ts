import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockConnectFirestoreEmulator = jest.fn();
const mockConnectAuthEmulator = jest.fn();
const mockDisableNetwork = jest.fn(() => Promise.resolve());
const mockInitializeApp = jest.fn((o: unknown) => ({ options: o }));

jest.mock('firebase/app', () => ({ initializeApp: (o: unknown) => mockInitializeApp(o) }));
jest.mock('firebase/firestore', () => ({
  getFirestore: () => ({ kind: 'db' }),
  setLogLevel: () => undefined,
  connectFirestoreEmulator: (...a: unknown[]) => mockConnectFirestoreEmulator(...a),
  disableNetwork: (...a: unknown[]) => mockDisableNetwork(...(a as [])),
}));
const mockSignInAnonymously = jest.fn(() => Promise.resolve({ user: { uid: 'u' } }));
jest.mock('firebase/auth', () => ({
  connectAuthEmulator: (...a: unknown[]) => mockConnectAuthEmulator(...a),
  signInAnonymously: (...a: unknown[]) => mockSignInAnonymously(...(a as [])),
}));
jest.mock('../data/authPersistence', () => ({ createAuth: () => ({ kind: 'auth', currentUser: null, authStateReady: () => Promise.resolve() }) }));

const ENV = ['EXPO_PUBLIC_FIREBASE_API_KEY', 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN', 'EXPO_PUBLIC_FIREBASE_PROJECT_ID', 'EXPO_PUBLIC_FIREBASE_APP_ID'] as const;

function load(dev: boolean, values: boolean) {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = dev;
  for (const k of ENV) {
    if (values) process.env[k] = `value-${k}`;
    else delete process.env[k];
  }
  let mod!: typeof import('../data/firebase');
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- a fresh module per case needs require
    mod = require('../data/firebase');
  });
  return mod;
}

describe('firebase instances', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  afterEach(() => {
    (globalThis as unknown as { __DEV__: boolean }).__DEV__ = true;
    for (const k of ENV) delete process.env[k];
  });

  it('development connects both emulators', () => {
    const m = load(true, false);
    m.getDb();
    m.getAppAuth();
    expect(mockConnectFirestoreEmulator).toHaveBeenCalledTimes(1);
    expect(mockConnectAuthEmulator).toHaveBeenCalledTimes(1);
    expect(m.isFirebaseConfigured()).toBe(true);
  });

  it('release with env values never connects an emulator and uses the values', () => {
    const m = load(false, true);
    m.getDb();
    m.getAppAuth();
    expect(mockConnectFirestoreEmulator).not.toHaveBeenCalled();
    expect(mockConnectAuthEmulator).not.toHaveBeenCalled();
    expect(mockInitializeApp).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'value-EXPO_PUBLIC_FIREBASE_API_KEY', projectId: 'value-EXPO_PUBLIC_FIREBASE_PROJECT_ID' }));
    expect(m.isFirebaseConfigured()).toBe(true);
  });

  it('release without values does not throw, is not configured, and keeps Firestore offline', () => {
    const m = load(false, false);
    expect(() => m.getDb()).not.toThrow();
    expect(() => m.getAppAuth()).not.toThrow();
    expect(m.isFirebaseConfigured()).toBe(false);
    expect(mockConnectFirestoreEmulator).not.toHaveBeenCalled();
    expect(mockConnectAuthEmulator).not.toHaveBeenCalled();
    expect(mockDisableNetwork).toHaveBeenCalledTimes(1);
  });

  it('release without values: signing in fails fast as the offline error, with no network call', async () => {
    load(false, false);
    let auth!: typeof import('../data/auth');
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- same isolated registry as the firebase module above
      auth = require('../data/auth');
    });
    await expect(auth.ensureSignedIn()).rejects.toMatchObject({ code: 'offline' });
    await expect(auth.signInApp()).rejects.toMatchObject({ code: 'offline' });
    expect(mockSignInAnonymously).not.toHaveBeenCalled();
  });

  it('a failing disableNetwork is handled, not left as an unhandled rejection', async () => {
    mockDisableNetwork.mockImplementationOnce(() => Promise.reject(new Error('nope')));
    const seen: unknown[] = [];
    const on = (e: unknown) => void seen.push(e);
    process.on('unhandledRejection', on);
    const m = load(false, false);
    expect(() => m.getDb()).not.toThrow();
    await new Promise((r) => setTimeout(r, 20));
    process.off('unhandledRejection', on);
    expect(seen).toEqual([]);
  });
});
