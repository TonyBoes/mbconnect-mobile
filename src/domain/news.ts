// News rules, ported from mbc-app (data.service.ts, news-item.model.ts, news-category.model.ts). Pure.
import { altText } from './altText';
import { isSafeUrl } from '../html/parseHtml';

/** Shape of a `news` document (owned by mbconnect-dashboard). Times are epoch ms here: the source converts Timestamps. */
export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  /** Restricted Markdown, see bodyFormat.ts. */
  body: string;
  publishAt: number;
  expiresAt?: number;
  image?: string;
  /** Picture description (screen readers), from the dashboard. */
  imageAlt?: string;
  link?: string;
  linkLabel?: string;
  linkType?: 'web' | 'pdf';
  /** A newsCategories document id. */
  category?: string;
  pinned?: boolean;
}

/** Shape of a `newsCategories` document. */
export interface NewsCategory {
  id: string;
  name: string;
  /** Stand-in image for stories in this category without their own. */
  image: string;
  /** Picture description (screen readers), from the dashboard. */
  imageAlt?: string;
  order: number;
  active: boolean;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** The rules compare publishAt with the server clock; a fast phone clock must not get the query refused. */
export const NEWS_BOUND_MARGIN_MS = 5 * MINUTE_MS;
/** Extra offsets tried, in order, when a news query is refused with permission-denied. */
export const NEWS_RETRY_OFFSETS_MS = [HOUR_MS, DAY_MS];
export const NEWS_RECENT_LIMIT = 30;
export const NEWS_PINNED_LIMIT = 10;
/** The time-bounded listeners are re-attached this often (and on resume), since the bound is fixed per attach. */
export const REATTACH_INTERVAL_MS = HOUR_MS;

/** publishAt bound (epoch ms) for a news query; attempts 1 and 2 are retries after a refusal. Null once used up. */
export function newsBound(nowMs: number, attempt = 0): number | null {
  if (attempt < 0 || attempt > NEWS_RETRY_OFFSETS_MS.length) return null;
  const extra = attempt === 0 ? 0 : NEWS_RETRY_OFFSETS_MS[attempt - 1];
  return nowMs - NEWS_BOUND_MARGIN_MS - extra;
}

/** Dedupes by id, drops expired, pinned first then newest. */
export function mergeNews(recent: NewsItem[], pinned: NewsItem[], nowMs: number): NewsItem[] {
  const byId = new Map<string, NewsItem>();
  for (const item of [...recent, ...pinned]) byId.set(item.id, item);
  return [...byId.values()]
    .filter((item) => !item.expiresAt || item.expiresAt > nowMs)
    .sort((a, b) => (!!a.pinned !== !!b.pinned ? (a.pinned ? -1 : 1) : b.publishAt - a.publishAt));
}

/** A story that is only a link: tapping it opens the link (list and Home) instead of a detail page. */
export function isLinkOnly(item: Pick<NewsItem, 'body' | 'link'>): boolean {
  return !!item.link && isSafeUrl(item.link) && item.body.trim() === '';
}

const byOrder = (a: NewsCategory, b: NewsCategory) => a.order - b.order || a.name.localeCompare(b.name);
export const sortCategories = (cats: NewsCategory[]) => [...cats].sort(byOrder);

/** Categories offered as tabs: active only. */
export const activeNewsCategories = (cats: NewsCategory[]) => sortCategories(cats.filter((c) => c.active === true));

/** Category name to show; null when the id is missing, unknown or deactivated. */
export function categoryLabel(item: Pick<NewsItem, 'category'>, cats: NewsCategory[]): string | null {
  return cats.find((c) => c.id === item.category && c.active === true)?.name || null;
}

/** The description of the picture `resolveNewsImage` picks: the story's own, or its category's when that one stands in. Null when none (or the bundled placeholder). */
export function resolveNewsImageAlt(item: Pick<NewsItem, 'image' | 'imageAlt' | 'category'>, cats: NewsCategory[]): string | null {
  if (isRemote(item.image)) return altText(item.imageAlt) ?? null;
  const own = cats.find((c) => c.id === item.category);
  return isRemote(own?.image) ? (altText(own?.imageAlt) ?? null) : null;
}

const isRemote = (url: string | undefined): url is string => !!url && /^https:\/\//i.test(url);

/**
 * Story image, else its category's (active or not: old stories keep their look), else null, which the screen
 * draws as the bundled placeholder. Relative paths (the seeded placeholders) can't load on a phone, so they count as none.
 */
export function resolveNewsImage(item: Pick<NewsItem, 'image' | 'category'>, cats: NewsCategory[]): string | null {
  if (isRemote(item.image)) return item.image;
  const own = cats.find((c) => c.id === item.category)?.image;
  return isRemote(own) ? own : null;
}
