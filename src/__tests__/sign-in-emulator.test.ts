import { describe, expect, it } from '@jest/globals';
import '../test-support/nodeFetch'; // first: firebase/auth captures the global fetch when it loads
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';

import { ensureSignedIn } from '../data/ensureSignedIn';

// Runs ensureSignedIn against the Auth emulator. Skipped unless FIREBASE_AUTH_EMULATOR_HOST is set:
//   FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350 pnpm jest src/__tests__/sign-in-emulator
// It creates one anonymous account and never clears the emulator.
const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const emulator = host ? describe : describe.skip;

emulator('ensureSignedIn against the Auth emulator', () => {
  it('returns a uid, and a second call returns the same uid', async () => {
    const auth = getAuth(initializeApp({ projectId: 'demo-mbc', apiKey: 'demo-key' }, 'sign-in-emulator-test'));
    connectAuthEmulator(auth, `http://${host}`, { disableWarnings: true });
    const first = await ensureSignedIn(auth, () => signInAnonymously(auth));
    const second = await ensureSignedIn(auth, () => signInAnonymously(auth));
    expect(first).toMatch(/\S+/);
    expect(second).toBe(first);
    await auth.signOut();
  });
});
