import { describe, expect, it, jest } from '@jest/globals';

import { CALENDAR_MAX_AGE_MS, createCalendarController, type CalendarSource } from '../data/calendarController';
import { createContentCache, type KeyValueStore } from '../data/contentCache';
import type { CalendarEvent } from '../domain/calendar';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};
const ev = (id: string): CalendarEvent => ({ id, title: id, summary: '', start: 1, end: 2 });

const setup = () => {
  let t = 1_000_000;
  const now = () => t;
  const cache = createContentCache(store(), now);
  const fetch = jest.fn<CalendarSource['fetch']>().mockResolvedValue([ev('a')]);
  const make = () => createCalendarController({ source: { fetch }, cache, now });
  return { fetch, make, advance: (ms: number) => void (t += ms) };
};

describe('calendar controller', () => {
  it('is checking, then fresh with the events after a cold fetch', async () => {
    const { make, fetch } = setup();
    const c = make();
    expect(c.getState().freshness).toBe('checking');
    await c.start();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(c.getState().events.map((e) => e.id)).toEqual(['a']);
    expect(c.getState().freshness).toBe('fresh');
  });

  it('uses a young cache without fetching, and counts it fresh', async () => {
    const { make, fetch, advance } = setup();
    await make().start();
    advance(CALENDAR_MAX_AGE_MS - 1);
    const second = make();
    await second.start();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(second.getState().events).toHaveLength(1);
    expect(second.getState().freshness).toBe('fresh');
  });

  it('fetches again at start once the cache is older than the max age', async () => {
    const { make, fetch, advance } = setup();
    await make().start();
    advance(CALENDAR_MAX_AGE_MS + 1);
    await make().start();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keeps the old events and says stale when the re-fetch fails', async () => {
    const { make, fetch, advance } = setup();
    await make().start();
    advance(CALENDAR_MAX_AGE_MS + 1);
    fetch.mockRejectedValue(new Error('offline'));
    const c = make();
    await c.start();
    expect(c.getState().events).toHaveLength(1);
    expect(c.getState().freshness).toBe('stale');
  });

  it('says unavailable when a cold fetch fails, and recovers on resume', async () => {
    const { make, fetch } = setup();
    fetch.mockRejectedValueOnce(new Error('offline'));
    const c = make();
    await c.start();
    expect(c.getState().freshness).toBe('unavailable');
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(c.getState().freshness).toBe('fresh');
  });

  it('re-checks on resume only when stale', async () => {
    const { make, fetch, advance } = setup();
    const c = make();
    await c.start();
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(1);
    advance(CALENDAR_MAX_AGE_MS + 1);
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
