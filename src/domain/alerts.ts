// Alert rules, ported from mbc-app (data.service.ts, alert.model.ts). Pure: no storage, no Firestore.

/** Shape of an `alerts` document (owned by mbconnect-dashboard; read-only here). */
export interface Alert {
  /** Firestore document id. Missing on alerts cached before ids were attached. */
  id?: string;
  title: string;
  subtitle?: string;
  content: string;
  priority: number;
  webLink?: string;
  webLabel?: string;
  pdfLink?: string;
  pdfLabel?: string;
  thumb?: string;
  /** Picture description (screen readers), from the dashboard. */
  thumbAlt?: string;
  /** Ionic colour name set in the dashboard; the app maps it to its own status tones. */
  color?: string;
  year: number;
}

/** The seen-id list is capped so it cannot grow without bound; the oldest ids drop first. */
export const MAX_SEEN_ALERT_IDS = 500;

/** Alerts of the flags year, lowest priority number first. */
export function listedAlerts(all: Alert[], year: number): Alert[] {
  return all.filter((x) => Number(x.year) === year).sort((x, y) => x.priority - y.priority);
}

/** Alerts without an id can't be tracked, so they count as read. */
export function countUnread(alerts: Alert[], seen: ReadonlySet<string>): number {
  return alerts.filter((x) => !!x.id && !seen.has(x.id)).length;
}

/** The seen ids after reading these alerts. No pruning against the current list: it may be empty or cached. */
export function addSeen(existing: string[], read: Alert[]): string[] {
  const known = new Set(existing);
  const fresh = read.map((x) => x.id).filter((id): id is string => !!id && !known.has(id));
  return [...existing, ...new Set(fresh)].slice(-MAX_SEEN_ALERT_IDS);
}

export interface SyncState {
  fromCache: boolean;
  lastSyncedAt: number | null;
}

/** 'checking' is the short wait after a listener starts, before an empty cache may be called a failure. */
export type Freshness = 'checking' | 'fresh' | 'stale' | 'unavailable';

/** What a data screen should tell the user. Only `fromCache` says whether the server was actually reached. */
export function freshnessOf(sync: SyncState, hasContent: boolean): Exclude<Freshness, 'checking'> {
  if (!sync.fromCache) return 'fresh';
  if (sync.lastSyncedAt === null && !hasContent) return 'unavailable';
  return 'stale';
}

const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "at 2:15 PM", "yesterday at 9:05 AM" or "on Fri 18 Sep", by calendar day (not 24 hour blocks). */
export function formatSyncedAt(ts: number, now: Date = new Date()): string {
  const d = new Date(ts);
  const today = dayStart(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const day = dayStart(d).getTime();
  if (day === today.getTime()) return `at ${time.format(d)}`;
  if (day === yesterday.getTime()) return `yesterday at ${time.format(d)}`;
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d);
  const month = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d);
  return `on ${weekday} ${d.getDate()} ${month}`;
}
