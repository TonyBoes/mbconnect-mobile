import { describe, expect, it } from '@jest/globals';

import { activeNewsCategories, categoryLabel, isLinkOnly, mergeNews, newsBound, resolveNewsImage, type NewsCategory, type NewsItem } from '../domain/news';

const MIN = 60_000;
const HOUR = 60 * MIN;
const NOW = Date.UTC(2026, 11, 9, 18, 0);
const item = (id: string, publishAt: number, extra: Partial<NewsItem> = {}): NewsItem => ({ id, title: id, summary: '', body: 'b', publishAt, ...extra });
const cat = (id: string, order: number, extra: Partial<NewsCategory> = {}): NewsCategory => ({ id, name: id.toUpperCase(), image: '', order, active: true, ...extra });

describe('news bound', () => {
  it('is five minutes behind the device clock, then an hour and a day further back on retries', () => {
    expect(newsBound(NOW)).toBe(NOW - 5 * MIN);
    expect(newsBound(NOW, 1)).toBe(NOW - 5 * MIN - HOUR);
    expect(newsBound(NOW, 2)).toBe(NOW - 5 * MIN - 24 * HOUR);
    expect(newsBound(NOW, 3)).toBeNull();
  });
});

describe('merging recent and pinned news', () => {
  it('puts pinned first, then newest first', () => {
    const merged = mergeNews([item('new', NOW - 1), item('old', NOW - 5)], [item('pin', NOW - 99, { pinned: true })], NOW);
    expect(merged.map((n) => n.id)).toEqual(['pin', 'new', 'old']);
  });
  it('lists a story once when both queries returned it', () => {
    const a = item('a', NOW - 1, { pinned: true });
    expect(mergeNews([a], [a], NOW)).toHaveLength(1);
  });
  it('drops expired stories, keeps ones that expire later', () => {
    const merged = mergeNews([item('gone', NOW - 9, { expiresAt: NOW - 1 }), item('stays', NOW - 8, { expiresAt: NOW + 1 })], [], NOW);
    expect(merged.map((n) => n.id)).toEqual(['stays']);
  });
});

describe('link-only stories', () => {
  it('is a link with an empty body', () => {
    expect(isLinkOnly(item('a', 1, { body: '', link: 'https://x.org' }))).toBe(true);
    expect(isLinkOnly(item('a', 1, { body: '  \n', link: 'https://x.org' }))).toBe(true);
  });
  it('is not when there is a body or no link', () => {
    expect(isLinkOnly(item('a', 1, { body: 'text', link: 'https://x.org' }))).toBe(false);
    expect(isLinkOnly(item('a', 1, { body: '' }))).toBe(false);
  });
  it('is not when the link is not one the app opens', () => {
    expect(isLinkOnly(item('a', 1, { body: '', link: 'javascript:alert(1)' }))).toBe(false);
  });
});

describe('categories', () => {
  const cats = [cat('b', 2), cat('a', 1), cat('old', 0, { active: false, image: 'https://img/old.jpg' })];
  it('offers active ones in order', () => {
    expect(activeNewsCategories(cats).map((c) => c.id)).toEqual(['a', 'b']);
  });
  it('labels by active category only', () => {
    expect(categoryLabel(item('x', 1, { category: 'a' }), cats)).toBe('A');
    expect(categoryLabel(item('x', 1, { category: 'old' }), cats)).toBeNull();
    expect(categoryLabel(item('x', 1), cats)).toBeNull();
  });
});

describe('story image', () => {
  const cats = [cat('a', 1, { image: 'https://img/cat.jpg' }), cat('rel', 2, { image: 'assets/images/x.jpg' })];
  it('uses the story image, else its category image, else nothing (the bundled placeholder)', () => {
    expect(resolveNewsImage(item('x', 1, { image: 'https://img/own.jpg', category: 'a' }), cats)).toBe('https://img/own.jpg');
    expect(resolveNewsImage(item('x', 1, { category: 'a' }), cats)).toBe('https://img/cat.jpg');
    expect(resolveNewsImage(item('x', 1, { category: 'nope' }), cats)).toBeNull();
  });
  it('skips relative image paths, which cannot load on a phone', () => {
    expect(resolveNewsImage(item('x', 1, { image: 'assets/images/y.jpg', category: 'a' }), cats)).toBe('https://img/cat.jpg');
    expect(resolveNewsImage(item('x', 1, { image: 'assets/images/y.jpg', category: 'rel' }), cats)).toBeNull();
  });
});
