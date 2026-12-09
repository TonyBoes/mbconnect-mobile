// Small rules of the hunt sign-up form and the hunt pages, ported from mbc-app's attendee-form.ts and passport-hunt.page.ts.
import { CALENDAR_TZ } from './calendarFormat';
import { HuntUnavailableError } from './passport';

export const PRIVACY_POLICY_URL = 'https://mobaptist.org/app-privacy-policy/';
export const EMAIL_MESSAGE = 'Enter a valid email address';
export const CONSENT_LABEL = 'I agree to share my name, email and church with the booths I visit';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isValidEmail = (v: string): boolean => EMAIL.test(v.trim());

export type StartErrorKind = 'gone' | 'connection' | 'other';
// The network, not the app or the hunt: our timeouts, the SDK's offline codes and sign-in giving up.
const CONNECTION_CODES = new Set(['timeout', 'unavailable', 'deadline-exceeded', 'auth/network-request-failed', 'offline']);

/** Which of the three start messages to show. (A hunt that leaves the list mid-request swaps the whole page for the not-available card.) */
export function startErrorKind(err: unknown): StartErrorKind {
  const code = (err as { code?: unknown } | null)?.code;
  if (code === new HuntUnavailableError().code) return 'gone';
  return typeof code === 'string' && CONNECTION_CODES.has(code) ? 'connection' : 'other';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Oct 27, 2026". A date-only value is that calendar date; a timestamp is read in the meeting's time zone. */
export function formatHuntDate(value: string): string {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) return `${MONTHS[Number(dateOnly[2]) - 1]} ${Number(dateOnly[3])}, ${dateOnly[1]}`;
  const t = new Date(value);
  if (Number.isNaN(t.getTime())) return value;
  return t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: CALENDAR_TZ });
}

/** "Oct 26, 2026, 10:00 AM" in the meeting's time zone, for the time a booth was visited. */
export function formatVisitTime(iso: string): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return iso;
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: CALENDAR_TZ, ...o }).format(t);
  // Newer ICU puts a narrow no-break space before AM/PM; keep the text the same on every engine.
  return `${f({ month: 'short', day: 'numeric', year: 'numeric' })}, ${f({ hour: 'numeric', minute: '2-digit' })}`.replace(/[\u202f\u00a0]/g, ' ');
}
