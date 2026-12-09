import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { friendlySubmitError, OFFLINE_MESSAGE } from '../domain/baptismSend';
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

  it('shares one in-flight sign-in between concurrent and retried calls', async () => {
    const auth = { authStateReady: async () => {}, currentUser: null as { uid: string } | null };
    let finish!: (v: { user: { uid: string } }) => void;
    const signIn = jest.fn(() => new Promise<{ user: { uid: string } }>((r) => (finish = r)));
    const a = ensureSignedIn(auth, signIn);
    const b = ensureSignedIn(auth, signIn);
    await jest.advanceTimersByTimeAsync(0);
    finish({ user: { uid: 'anon-1' } });
    expect(await Promise.all([a, b])).toEqual(['anon-1', 'anon-1']);
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it('a retry after a timeout joins the sign-in still running, not a second one', async () => {
    const auth = { authStateReady: async () => {}, currentUser: null as { uid: string } | null };
    let finish!: (v: { user: { uid: string } }) => void;
    const signIn = jest.fn(() => new Promise<{ user: { uid: string } }>((r) => (finish = r)));
    const first = expect(ensureSignedIn(auth, signIn)).rejects.toBeInstanceOf(OfflineError);
    await jest.advanceTimersByTimeAsync(15000);
    await first;
    const retry = ensureSignedIn(auth, signIn);
    await jest.advanceTimersByTimeAsync(0);
    finish({ user: { uid: 'anon-2' } });
    expect(await retry).toBe('anon-2');
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it('starts a fresh sign-in after the earlier one failed', async () => {
    const auth = { authStateReady: async () => {}, currentUser: null as { uid: string } | null };
    const signIn = jest.fn<() => Promise<{ user: { uid: string } }>>().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce({ user: { uid: 'ok' } });
    await expect(ensureSignedIn(auth, signIn)).rejects.toThrow('x');
    expect(await ensureSignedIn(auth, signIn)).toBe('ok');
  });

  it('a sign-in timeout reads as the offline message to the user', async () => {
    const auth = { authStateReady: async () => {}, currentUser: null };
    const result = ensureSignedIn(auth, () => new Promise(() => {})).catch((e) => friendlySubmitError(e));
    await jest.advanceTimersByTimeAsync(15000);
    expect(await result).toBe(OFFLINE_MESSAGE);
  });
});
