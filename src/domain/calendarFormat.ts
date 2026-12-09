// Calendar date and time text. Events are authored in Central time so everyone sees the same dates, so everything is
// formatted in America/Chicago through Intl (no date library). Uses only Intl.DateTimeFormat with `timeZone`,
// `format` and `formatToParts`; it deliberately avoids `timeZoneName: 'longOffset'`, which Hermes does not document.
import type { CalendarEvent } from './calendar';

export const CALENDAR_TZ = 'America/Chicago';

export interface FormatOptions {
  /** Zone to display in; Chicago unless a test says otherwise. */
  tz?: string;
  /** The device's zone. A timed event gets a " CT" label when it differs; omitted means no label. */
  deviceTz?: string;
}

export interface EventSpan {
  start: number;
  end: number;
  allDay?: boolean;
}

export const spanOf = (e: Pick<CalendarEvent, 'start' | 'end' | 'allDay'>): EventSpan => ({ start: e.start, end: e.end, allDay: e.allDay });

/** The device's IANA zone; Chicago when it cannot be read. */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || CALENDAR_TZ;
  } catch {
    return CALENDAR_TZ;
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = tz + JSON.stringify(opts);
  let f = formatters.get(key);
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts })));
  return f;
}

// Newer ICU puts a narrow no-break space before AM/PM; normalise so output is stable across engines.
const clean = (s: string) => s.replace(/[  ]/g, ' ');

function parts(ms: number, tz: string, opts: Intl.DateTimeFormatOptions): Record<string, string> {
  return Object.fromEntries(fmt(tz, opts).formatToParts(ms).map((x) => [x.type, x.value]));
}

function ymd(ms: number, tz: string): { y: number; m: number; d: number } {
  const p = parts(ms, tz, { year: 'numeric', month: 'numeric', day: 'numeric' });
  return { y: +p.year, m: +p.month, d: +p.day };
}

const sameDay = (a: number, b: number, tz: string) => {
  const x = ymd(a, tz);
  const y = ymd(b, tz);
  return x.y === y.y && x.m === y.m && x.d === y.d;
};

const monthShort = (ms: number, tz: string) => fmt(tz, { month: 'short' }).format(ms);
const dayLong = (ms: number, tz: string) => clean(fmt(tz, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(ms));
const timeOf = (ms: number, tz: string) => clean(fmt(tz, { hour: 'numeric', minute: '2-digit' }).format(ms));

/** The zone's UTC offset in minutes at `ms`, from its wall-clock parts. */
function offsetMinutes(ms: number, tz: string): number {
  const p = parts(ms, tz, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
  const wall = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((wall - Math.floor(ms / 1000) * 1000) / 60_000);
}

/** Compared by UTC offset at the event's time, so Central aliases (US/Central, Menominee) and DST edges need no list.
 * A no-break space, so a narrow list row never wraps "CT" onto a line of its own. */
function ctLabel(at: number, o: FormatOptions): string {
  const tz = o.tz ?? CALENDAR_TZ;
  if (!o.deviceTz || tz !== CALENDAR_TZ) return '';
  try {
    return offsetMinutes(at, o.deviceTz) !== offsetMinutes(at, tz) ? ' CT' : '';
  } catch {
    return ''; // a device can report a zone Intl rejects (seen: "Etc/Unknown"); show times unlabelled rather than fail
  }
}

/** "Tue, Dec 8, 2026", "Dec 14 – 16, 2026", "Nov 30 – Dec 2, 2026", "Dec 30, 2026 – Jan 2, 2027". */
export function formatEventDates(s: EventSpan, o: FormatOptions = {}): string {
  const tz = o.tz ?? CALENDAR_TZ;
  if (s.end <= s.start || sameDay(s.start, s.end, tz)) return dayLong(s.start, tz);
  const a = ymd(s.start, tz);
  const b = ymd(s.end, tz);
  const mon = (ms: number) => monthShort(ms, tz);
  if (a.y !== b.y) return `${mon(s.start)} ${a.d}, ${a.y} – ${mon(s.end)} ${b.d}, ${b.y}`;
  if (a.m !== b.m) return `${mon(s.start)} ${a.d} – ${mon(s.end)} ${b.d}, ${a.y}`;
  return `${mon(s.start)} ${a.d} – ${b.d}, ${a.y}`;
}

/** "All day", "9:00 AM – 3:00 PM", "9:00 AM" (no end time), or '' for a multi-day timed span (see formatEventWhen). */
export function formatEventTime(s: EventSpan, o: FormatOptions = {}): string {
  const tz = o.tz ?? CALENDAR_TZ;
  if (s.allDay) return 'All day';
  if (!sameDay(s.start, s.end, tz)) return '';
  const a = timeOf(s.start, tz);
  return (s.end > s.start ? `${a} – ${timeOf(s.end, tz)}` : a) + ctLabel(s.start, o);
}

/** One line for list rows and the detail header. */
export function formatEventWhen(s: EventSpan, o: FormatOptions = {}): string {
  const tz = o.tz ?? CALENDAR_TZ;
  if (s.allDay) return `${formatEventDates(s, o)} · All day`;
  if (sameDay(s.start, s.end, tz) || s.end <= s.start) return `${dayLong(s.start, tz)} · ${formatEventTime(s, o)}`;
  return `${dayLong(s.start, tz)}, ${timeOf(s.start, tz)} – ${dayLong(s.end, tz)}, ${timeOf(s.end, tz)}${ctLabel(s.start, o)}`;
}

/** Month and day number for the list's date block. */
export function eventDateBlock(start: number, tz: string = CALENDAR_TZ): { month: string; day: number } {
  return { month: monthShort(start, tz).toUpperCase(), day: ymd(start, tz).d };
}

export interface MonthGroup<T> {
  key: string;
  label: string;
  events: T[];
}

/** Groups consecutive events by the month they start in; keeps the incoming order either way. */
export function groupByMonth<T extends Pick<CalendarEvent, 'start'>>(events: T[], tz = CALENDAR_TZ): MonthGroup<T>[] {
  const groups: MonthGroup<T>[] = [];
  for (const e of events) {
    const { y, m } = ymd(e.start, tz);
    const key = `${y}-${String(m).padStart(2, '0')}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.events.push(e);
    else groups.push({ key, label: fmt(tz, { month: 'long', year: 'numeric' }).format(e.start), events: [e] });
  }
  return groups;
}
