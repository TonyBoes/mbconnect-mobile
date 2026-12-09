import type { Flags } from '../data/flags';

export type AppMode = 'meeting' | 'yearRound';

const TIME_ZONE = 'America/Chicago';
const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const chicagoFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar date in Chicago at `now`, as 'YYYY-MM-DD'. */
export function chicagoDate(now: Date): string {
  const parts = Object.fromEntries(chicagoFormat.formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Whole days since the epoch for a valid ISO date, else null. UTC maths, so DST never shifts a day. */
function dayNumber(iso: string | undefined): number | null {
  const m = iso ? ISO_DATE.exec(iso) : null;
  if (!m) return null;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const back = new Date(ms);
  // Date.UTC rolls 2026-02-31 into March; reject it instead.
  if (back.getUTCMonth() !== +m[2] - 1 || back.getUTCDate() !== +m[3]) return null;
  return ms / DAY_MS;
}

const isoOf = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** Saturday on or before `start` through the Thursday on or after `end`, inclusive; null for missing or bad dates. */
export function meetingWindow(
  start: string | undefined,
  end: string | undefined,
): { from: string; to: string } | null {
  const s = dayNumber(start);
  const e = dayNumber(end);
  if (s === null || e === null || e < s) return null;
  const dow = (day: number) => new Date(day * DAY_MS).getUTCDay();
  return { from: isoOf(s - ((dow(s) + 1) % 7)), to: isoOf(e + ((4 - dow(e) + 7) % 7)) };
}

export function modeFor(flags: Pick<Flags, 'meetingStart' | 'meetingEnd' | 'appMode'>, now: Date): AppMode {
  if (flags.appMode === 'meeting' || flags.appMode === 'yearRound') return flags.appMode;
  const window = meetingWindow(flags.meetingStart, flags.meetingEnd);
  const today = chicagoDate(now);
  return window && today >= window.from && today <= window.to ? 'meeting' : 'yearRound';
}

/** October or November in Chicago. */
export function isMeetingSeason(now: Date): boolean {
  const month = chicagoDate(now).slice(5, 7);
  return month === '10' || month === '11';
}
