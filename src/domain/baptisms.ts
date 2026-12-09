// MB Baptisms form rules, ported from mbc-app (baptisms.page.ts, baptism.service.ts).
import { CALENDAR_TZ } from './calendarFormat';

export const MAX_COUNT = 500;
export const NAME_MAX = 100;
/** An update this recent makes the user confirm the new baptisms are not already counted. */
export const RECENT_UPDATE_DAYS = 14;
export const COUNT_MESSAGE = `Enter a whole number from 1 to ${MAX_COUNT}.`;

export interface Totals {
  total: number;
  lastUpdatedAt: Date | null;
}

/** The security rules compare `year` to request.time.year(), which is UTC; so does mbc-app. */
export const baptismYear = (nowMs: number): number => new Date(nowMs).getUTCFullYear();
export const totalsDocId = (orgId: string, year: number): string => `${orgId}_${year}`;

export const isCountValid = (text: string): boolean => /^\d+$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= MAX_COUNT;
/** Inline message once something is typed; null when empty (the label already says what is needed). */
export const countError = (text: string): string | null => (text.trim() === '' || isCountValid(text) ? null : COUNT_MESSAGE);
export const isNameValid = (name: string): boolean => name.trim().length > 0 && name.trim().length <= NAME_MAX;

/** True when the last update is within RECENT_UPDATE_DAYS, so the user must confirm. */
export const needsConfirm = (lastUpdatedAt: Date | null | undefined, nowMs: number): boolean =>
  !!lastUpdatedAt && nowMs - lastUpdatedAt.getTime() < RECENT_UPDATE_DAYS * 86_400_000;

/** "Mon D, YYYY" in Central time, like the rest of the app. */
export const formatUpdateDate = (d: Date): string =>
  new Intl.DateTimeFormat('en-US', { timeZone: CALENDAR_TZ, month: 'short', day: 'numeric', year: 'numeric' }).format(d);

export const totalsSentence = (total: number, year: number): string =>
  `So far in ${year}, ${total} ${total === 1 ? 'baptism has' : 'baptisms have'} been shared for this church.`;
