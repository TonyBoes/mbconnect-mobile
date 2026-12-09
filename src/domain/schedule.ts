import type { IconName } from '../ui/Icon';

export interface ScheduleItem {
  title: string;
  time: string;
  detail: string;
  icon: IconName;
  event: 'am' | 'pc';
  highlight?: boolean;
  session: number;
}

/** Search across every row (both programs) by title or detail, case-insensitive. An empty query finds nothing. */
export function searchSchedule(items: readonly ScheduleItem[], query: string): ScheduleItem[] {
  const q = query.toLowerCase();
  if (!q) return [];
  return items.filter((i) => i.title.toLowerCase().includes(q) || i.detail.toLowerCase().includes(q));
}

export const sessionRows = (items: readonly ScheduleItem[], event: 'am' | 'pc', session: number) => items.filter((i) => i.event === event && i.session === session);

// Session headings and dates, as in mbc-app.
export const AM_SESSIONS = [
  { session: 1, title: 'Monday Afternoon', date: 'October 26' },
  { session: 2, title: 'Monday Evening', date: 'October 26' },
  { session: 3, title: 'Tuesday Morning', date: 'October 27' },
  { session: 4, title: 'Tuesday Afternoon', date: 'October 27' },
] as const;
export const PC_SESSIONS = [
  { session: 1, title: 'Monday Morning', date: 'October 26' },
  { session: 2, title: 'Monday Afternoon', date: 'October 26' },
] as const;

/** The heading a search result shows for its session, e.g. "Monday Evening". */
export function sessionTitle(item: ScheduleItem): string {
  const list = item.event === 'pc' ? PC_SESSIONS : AM_SESSIONS;
  return list.find((s) => s.session === item.session)?.title ?? '';
}
export function sessionDate(item: ScheduleItem): string {
  const list = item.event === 'pc' ? PC_SESSIONS : AM_SESSIONS;
  return list.find((s) => s.session === item.session)?.date ?? '';
}
