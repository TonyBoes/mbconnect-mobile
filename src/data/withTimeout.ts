import { TimeoutError } from '../domain/baptismSend';

/** How long a Baptisms network call may take before the screen gives up. */
export const NETWORK_TIMEOUT_MS = 15000;

/** Rejects with TimeoutError when `p` has not settled in `ms`. A late failure of `p` is not an unhandled rejection. */
export function withTimeout<T>(p: Promise<T>, ms: number = NETWORK_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError()), ms);
  });
  p.catch(() => {});
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}
