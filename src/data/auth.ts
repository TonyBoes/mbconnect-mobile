import { signInAnonymously } from 'firebase/auth';

import { ensureSignedIn as ensure } from './ensureSignedIn';
import { getAppAuth } from './firebase';

/** The signed-in user's id, signing in anonymously first if needed. Rejects with OfflineError after 15 s. */
export function ensureSignedIn(): Promise<string> {
  const auth = getAppAuth();
  return ensure(auth, () => signInAnonymously(auth));
}
