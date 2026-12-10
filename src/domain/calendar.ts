// Calendar rules, ported from mbc-app (calendar-event.model.ts, calendar-format.ts, data.service.ts). Pure.

/** Shape of a `calendarEvents` document (owned by mbconnect-dashboard). Times are epoch ms here: the source converts Timestamps. */
export interface CalendarEvent {
  id: string;
  title: string;
  start: number;
  /** Always written; equal to `start` when there is no end. */
  end: number;
  /** All-day: start and end are 00:00 America/Chicago on the first and last day. */
  allDay?: boolean;
  location?: string;
  address?: string;
  summary: string;
  /** Restricted Markdown, see bodyFormat.ts. */
  details?: string;
  category?: string;
  registrationUrl?: string;
  url?: string;
  image?: string;
  /** Picture description (screen readers), from the dashboard. */
  imageAlt?: string;
}

const DAY_MS = 86_400_000;

/** The query asks for events whose `end` is no earlier than this long ago. */
export const CALENDAR_WINDOW_MS = 90 * DAY_MS;

/** Earliest `end` (epoch ms) the calendar query asks for. */
export function calendarEndBound(nowMs: number): number {
  return nowMs - CALENDAR_WINDOW_MS;
}

/** Start ascending; ties by title so the order is stable. */
export function compareCalendarEvents(a: CalendarEvent, b: CalendarEvent): number {
  return a.start - b.start || a.title.localeCompare(b.title);
}

/** All-day events store the last day at its midnight, so they end a day later than `end` says. */
export function eventEndMs(e: Pick<CalendarEvent, 'end' | 'allDay'>): number {
  return e.end + (e.allDay ? DAY_MS : 0);
}

export function calendarEventEnded(e: Pick<CalendarEvent, 'end' | 'allDay'>, nowMs: number): boolean {
  return eventEndMs(e) <= nowMs;
}

/** Past = ended. Both lists keep the incoming order. */
export function splitCalendarEvents(events: CalendarEvent[], nowMs: number): { upcoming: CalendarEvent[]; past: CalendarEvent[] } {
  const upcoming: CalendarEvent[] = [];
  const past: CalendarEvent[] = [];
  for (const e of events) (calendarEventEnded(e, nowMs) ? past : upcoming).push(e);
  return { upcoming, past };
}

/** Only https links become buttons; the contract allows nothing else. */
export function safeHttpsUrl(url: string | undefined): string | null {
  return url && /^https:\/\//i.test(url.trim()) ? url.trim() : null;
}
