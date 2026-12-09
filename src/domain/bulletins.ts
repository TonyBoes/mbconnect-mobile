// Bulletins, ported from mbc-app (bulletin.model.ts, data.service.ts). Pure.

/** Shape of a `bulletins` document (owned by mbconnect-dashboard). */
export interface Bulletin {
  id: string;
  title: string;
  /** A PDF URL. */
  link: string;
  /** Changes when the PDF is replaced, so the device fetches it again. */
  revision?: string;
  year?: number;
  /** Ascending. */
  priority: number;
}

/** The bulletins for one meeting year, priority ascending (ties keep their order). */
export function bulletinsForYear(all: Bulletin[], year: number): Bulletin[] {
  return all.filter((b) => b.year === year).sort((a, b) => a.priority - b.priority);
}
