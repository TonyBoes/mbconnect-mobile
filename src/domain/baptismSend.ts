// The rules of sending a baptism update, ported from mbc-app's baptism.service.ts. No Firebase here.
export const BAPTISM_EMAIL = 'webmaster@mobaptist.org';
export const BAPTISM_COOLDOWN_MINUTES = 10;
export const OFFLINE_MESSAGE = 'You need an internet connection to send this update.';
export const GENERIC_SUBMIT_MESSAGE = "We couldn't send your update. Please try again.";

/** A network call that did not answer in time. */
export class TimeoutError extends Error {
  readonly code = 'timeout';
  constructor() {
    super('The request timed out.');
  }
}

/** This device's user sent an update less than BAPTISM_COOLDOWN_MINUTES ago. */
export class CooldownError extends Error {
  readonly code = 'cooldown';
  constructor(readonly minutesRemaining: number) {
    super(`Wait ${minutesRemaining} minute(s) before sending another update.`);
  }
}

/** Throws CooldownError when `lastAtMs` is inside the cooldown window at `nowMs`. */
export function assertCooldownElapsed(lastAtMs: number | null, nowMs: number = Date.now()): void {
  if (lastAtMs === null) return;
  const remaining = lastAtMs + BAPTISM_COOLDOWN_MINUTES * 60_000 - nowMs;
  if (remaining > 0) throw new CooldownError(Math.max(1, Math.ceil(remaining / 60_000)));
}

const OFFLINE_CODES = new Set(['timeout', 'offline', 'unavailable', 'deadline-exceeded', 'auth/network-request-failed']);

/** Friendly text for a failed send. Raw Firebase text never reaches the screen. */
export function friendlySubmitError(err: unknown): string {
  if (err instanceof CooldownError) {
    const n = err.minutesRemaining;
    return `You just sent an update. Please wait about ${n} ${n === 1 ? 'minute' : 'minutes'} before sending another.`;
  }
  const code = (err as { code?: string } | null)?.code ?? '';
  return OFFLINE_CODES.has(code) ? OFFLINE_MESSAGE : GENERIC_SUBMIT_MESSAGE;
}

/** The exact key set the rules require of a `baptismUpdates` document (`createdAt` is the server time). */
export interface BaptismUpdate {
  uid: string;
  orgId: string | null;
  churchName: string;
  churchCity: string;
  submitterName: string;
  count: number;
  year: number;
  churchNotFound: boolean;
}

/** mailto: link for the optional photos/videos email. CRLF line breaks, as mail clients expect. */
export function buildBaptismEmailUrl(churchName: string, city: string, submitterName: string): string {
  const body = [
    'Hello,',
    '',
    `Attached are photos/videos from recent baptisms at ${churchName} in ${city}. We just shared our baptism update through the MBC app.`,
    '',
    `Submitted by: ${submitterName}`,
    '',
    'We give the Missouri Baptist Convention permission to use these photos and videos in its publications, website and social media.',
    '',
    '(If a video is too large to attach, feel free to include a shared link instead.)',
    '',
    'Thank you for celebrating with us!',
  ].join('\r\n');
  return `mailto:${BAPTISM_EMAIL}?subject=${encodeURIComponent('Church Baptism Update')}&body=${encodeURIComponent(body)}`;
}
