import type { ImageSourcePropType } from 'react-native';

export interface EventItem {
  title: string;
  day: string;
  date: string;
  time: string;
  /** Local start, "YYYY-MM-DDTHH:mm". */
  datetime: string;
  image?: ImageSourcePropType;
  location?: string;
  room?: string;
  level?: string;
  address?: string;
  invitation?: boolean;
  registration?: boolean;
  type: string;
  details?: string;
  url?: string;
}

// An event is past once it started more than this long ago.
export const PAST_AFTER_MS = 30 * 60 * 1000;

/** Splits by start time into upcoming and past, each sorted by start (same-time events keep their file order). */
export function splitEvents(events: readonly EventItem[], nowMs: number): { upcoming: EventItem[]; past: EventItem[] } {
  const start = (e: EventItem) => new Date(e.datetime).getTime();
  const sorted = [...events].sort((a, b) => start(a) - start(b));
  const cutoff = nowMs - PAST_AFTER_MS;
  return { upcoming: sorted.filter((e) => start(e) >= cutoff), past: sorted.filter((e) => start(e) < cutoff) };
}
