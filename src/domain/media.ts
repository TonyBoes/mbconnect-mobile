// The audio and video archive, ported from mbc-app (media.model.ts, data.service.ts). Pure.

/** Shape of a `media` document (owned by mbconnect-dashboard). */
export interface Media {
  id: string;
  year: number;
  title: string;
  speakerName: string;
  /** Ascending within an event. */
  priority: number;
  /** 'am' = Annual Meeting, 'pc' = Pastor's Conference, anything else = Other. */
  event: string;
  /** Held back by the dashboard: never shown. */
  hold: boolean;
  videoLink?: string;
  audioLink?: string;
  /** A picture URL uploaded by the dashboard; when missing the app asks Vimeo for the video's default. */
  thumb?: string;
  /** Picture description (screen readers), from the dashboard. */
  thumbAlt?: string;
  notes?: string;
}

/** Annual Meeting = 0, Pastor's Conference = 1, anything else (including missing) = 2. */
export function mediaEventRank(event: string | null | undefined): number {
  const key = (event ?? '').trim().toLowerCase();
  return key === 'am' ? 0 : key === 'pc' ? 1 : 2;
}

export function mediaEventLabel(event: string | null | undefined): string {
  return ['Annual Meeting', "Pastor's Conference", 'Other'][mediaEventRank(event)];
}

function compareMedia(a: Media, b: Media): number {
  if (a.year !== b.year) return b.year - a.year;
  const rank = mediaEventRank(a.event) - mediaEventRank(b.event);
  return rank !== 0 ? rank : a.priority - b.priority;
}

/** Items not on hold: year descending, event rank, then priority. Ties keep their order. */
export function visibleMedia(all: Media[]): Media[] {
  return all.filter((x) => !x.hold).sort(compareMedia);
}

/** Each year once, newest first. */
export function mediaYears(all: Media[]): number[] {
  return [...new Set(all.map((x) => x.year))].sort((a, b) => b - a);
}

/** Items whose title, speaker or year contains the text (any case). */
export function searchMedia(all: Media[], text: string): Media[] {
  const q = text.trim().toLowerCase();
  if (!q) return all;
  return all.filter((x) => x.title.toLowerCase().includes(q) || x.speakerName.toLowerCase().includes(q) || String(x.year).includes(q));
}

/** The Vimeo video id in a stream link (`/external/<id>.`), or '' when there is none. */
export function vimeoId(url: string): string {
  return url.match(/external\/(\d+)\./)?.[1] ?? '';
}
