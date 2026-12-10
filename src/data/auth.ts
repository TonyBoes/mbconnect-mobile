import { signInAnonymously } from 'firebase/auth';

import { ensureSignedIn as ensure, OfflineError } from './ensureSignedIn';
import { getAppAuth, isFirebaseConfigured } from './firebase';

/**
 * Anonymous sign-in on the app's Auth. A build without its Firebase values has nowhere to sign in to, so it fails at
 * once as the offline error (what the screens already explain) instead of calling the network.
 */
export function signInApp(): Promise<{ user: { uid: string } }> {
  if (!isFirebaseConfigured()) return Promise.reject(new OfflineError());
  return signInAnonymously(getAppAuth());
}

/** The signed-in user's id, signing in anonymously first if needed. Rejects with OfflineError after 15 s, or at once when not configured. */
export function ensureSignedIn(): Promise<string> {
  return ensure(getAppAuth(), signInApp);
}
