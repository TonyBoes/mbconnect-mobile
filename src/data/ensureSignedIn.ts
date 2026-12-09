// Invisible anonymous sign-in for features that write (MB Baptisms). Like mbc-app's baptism.service.ts: wait for
// auth to restore a saved user, sign in anonymously only when there is none, give up after 15 s.
export const SIGN_IN_TIMEOUT_MS = 15000;

/** Raised when sign-in does not finish in time: the device is offline or the backend is unreachable. */
export class OfflineError extends Error {
  constructor() {
    super('Signing in timed out: the device looks offline.');
    this.name = 'OfflineError';
  }
}

export interface SignInAuth {
  authStateReady(): Promise<void>;
  currentUser: { uid: string } | null;
}

export async function ensureSignedIn(
  auth: SignInAuth,
  signInAnonymously: () => Promise<{ user: { uid: string } }>,
  timeoutMs: number = SIGN_IN_TIMEOUT_MS,
): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new OfflineError()), timeoutMs);
  });
  const signedIn = (async () => {
    await auth.authStateReady();
    if (auth.currentUser) return auth.currentUser.uid;
    return (await signInAnonymously()).user.uid;
  })();
  try {
    return await Promise.race([signedIn, timeout]);
  } finally {
    clearTimeout(timer);
    signedIn.catch(() => {}); // a late failure after the timeout is not an unhandled rejection
  }
}
