import { describe, expect, it } from '@jest/globals';

import { addSeen, countUnread, formatSyncedAt, freshnessOf, listedAlerts, MAX_SEEN_ALERT_IDS, type Alert } from '../domain/alerts';

const a = (id: string | undefined, priority = 1, year = 2026): Alert => ({ id, title: `t${id}`, content: '', priority, year });

describe('listedAlerts', () => {
  it('keeps the flags year and sorts by priority, lowest first', () => {
    const out = listedAlerts([a('c', 3), a('old', 1, 2025), a('b', 2), a('a', 1)], 2026);
    expect(out.map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('countUnread', () => {
  it('counts listed alerts whose id has not been seen', () => {
    expect(countUnread([a('1'), a('2'), a('3')], new Set(['2']))).toBe(2);
  });
  it('counts alerts with no id as read', () => {
    expect(countUnread([a(undefined), a('1')], new Set())).toBe(1);
  });
});

describe('addSeen', () => {
  it('appends new ids and skips known ones and missing ids', () => {
    expect(addSeen(['1'], [a('1'), a('2'), a(undefined), a('2')])).toEqual(['1', '2']);
  });
  it('caps the list at 500, dropping the oldest', () => {
    const existing = Array.from({ length: 499 }, (_, i) => `old${i}`);
    const out = addSeen(existing, [a('x'), a('y')]);
    expect(MAX_SEEN_ALERT_IDS).toBe(500);
    expect(out).toHaveLength(500);
    expect(out[0]).toBe('old1');
    expect(out.slice(-2)).toEqual(['x', 'y']);
  });
});

describe('freshnessOf', () => {
  it('fresh when the last answer came from the server, even if empty', () => {
    expect(freshnessOf({ fromCache: false, lastSyncedAt: 5 }, false)).toBe('fresh');
  });
  it('unavailable: cached, never synced, nothing to show', () => {
    expect(freshnessOf({ fromCache: true, lastSyncedAt: null }, false)).toBe('unavailable');
  });
  it('stale: cached with content, or has synced before', () => {
    expect(freshnessOf({ fromCache: true, lastSyncedAt: null }, true)).toBe('stale');
    expect(freshnessOf({ fromCache: true, lastSyncedAt: 5 }, false)).toBe('stale');
  });
});

describe('formatSyncedAt', () => {
  const now = new Date(2026, 8, 23, 16, 0);
  it('says today, yesterday, or the day', () => {
    expect(formatSyncedAt(new Date(2026, 8, 23, 14, 15).getTime(), now)).toBe('at 2:15 PM');
    expect(formatSyncedAt(new Date(2026, 8, 22, 9, 5).getTime(), now)).toBe('yesterday at 9:05 AM');
    expect(formatSyncedAt(new Date(2026, 8, 18, 9, 5).getTime(), now)).toBe('on Fri 18 Sep');
  });
});
