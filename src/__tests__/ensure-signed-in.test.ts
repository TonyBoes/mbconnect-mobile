import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { ensureSignedIn, OfflineError } from '../data/ensureSignedIn';

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('ensureSignedIn', () => {
  it('reuses an existing user without signing in again', async () => {
    const signIn = jest.fn(async () => ({ user: { uid: 'new' } }));
    const auth = { authStateReady: async () => {}, currentUser: { uid: 'saved' } };
    expect(await ensureSignedIn(auth, signIn)).toBe('saved');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('signs in anonymously when there is no user, after auth is ready', async () => {
    const auth = { authStateReady: async () => {}, currentUser: null };
    const signIn = jest.fn(async () => ({ user: { uid: 'anon-1' } }));
    expect(await ensureSignedIn(auth, signIn)).toBe('anon-1');
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it('gives the offline error when sign-in takes longer than 15 seconds', async () => {
    const auth = { authStateReady: async () => {}, currentUser: null };
    const result = ensureSignedIn(auth, () => new Promise(() => {}));
    const assertion = expect(result).rejects.toBeInstanceOf(OfflineError);
    await jest.advanceTimersByTimeAsync(14999);
    await jest.advanceTimersByTimeAsync(1);
    await assertion;
  });
});
