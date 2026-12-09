// Invisible anonymous sign-in for features that write (MB Baptisms). Like mbc-app's baptism.service.ts: wait for
// auth to restore a saved user, sign in anonymously only when there is none, give up after 15 s.
export const SIGN_IN_TIMEOUT_MS = 15000;

/** Raised when sign-in does not finish in time: the device is offline or the backend is unreachable. */
export class OfflineError extends Error {
  readonly code: string;
  constructor() {
    super('Signing in timed out: the device looks offline.');
    this.code = 'offline'; // one of baptismSend's OFFLINE_CODES, so the user reads the offline message
    this.name = 'OfflineError';
  }
}

export interface SignInAuth {
  authStateReady(): Promise<void>;
  currentUser: { uid: string } | null;
}

// One sign-in at a time per auth: concurrent calls, and a retry after a timeout, join it (never two anonymous users).
const inFlight = new WeakMap<object, Promise<string>>();

export async function ensureSignedIn(
  auth: SignInAuth,
  signInAnonymously: () => Promise<{ user: { uid: string } }>,
  timeoutMs: number = SIGN_IN_TIMEOUT_MS,
): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new OfflineError()), timeoutMs);
  });
  let signedIn = inFlight.get(auth);
  if (!signedIn) {
    const started: Promise<string> = (async () => {
      await auth.authStateReady();
      if (auth.currentUser) return auth.currentUser.uid;
      return (await signInAnonymously()).user.uid;
    })();
    signedIn = started;
    inFlight.set(auth, started);
    const clear = () => void (inFlight.get(auth) === started && inFlight.delete(auth));
    started.then(clear, clear);
  }
  const shared = signedIn;
  try {
    return await Promise.race([shared, timeout]);
  } finally {
    clearTimeout(timer);
    shared.catch(() => {}); // a late failure after the timeout is not an unhandled rejection
  }
}
