// Ported from mbc-app's calendar-format.spec.ts. Jest runs on Node, which proves the logic, not Hermes's Intl.
import { describe, expect, it } from '@jest/globals';

import { calendarEndBound, calendarEventEnded, CALENDAR_WINDOW_MS, safeHttpsUrl, splitCalendarEvents, type CalendarEvent } from '../domain/calendar';
import { deviceTimeZone, eventDateBlock, formatEventDates, formatEventTime, formatEventWhen, groupByMonth } from '../domain/calendarFormat';

const utc = (iso: string) => Date.parse(iso);
// December is CST (UTC-6); June is CDT (UTC-5).
const span = (start: string, end: string, allDay?: boolean) => ({ start: utc(start), end: utc(end), allDay });

describe('formatEventDates', () => {
  it('single day', () => {
    expect(formatEventDates(span('2026-12-08T15:00:00Z', '2026-12-08T21:00:00Z'))).toBe('Tue, Dec 8, 2026');
  });
  it('all-day with equal start and end is one day', () => {
    expect(formatEventDates(span('2026-12-08T06:00:00Z', '2026-12-08T06:00:00Z', true))).toBe('Tue, Dec 8, 2026');
  });
  it('multi-day in one month', () => {
    expect(formatEventDates(span('2026-12-14T06:00:00Z', '2026-12-16T06:00:00Z', true))).toBe('Dec 14 – 16, 2026');
  });
  it('spanning months', () => {
    expect(formatEventDates(span('2026-11-30T06:00:00Z', '2026-12-02T06:00:00Z', true))).toBe('Nov 30 – Dec 2, 2026');
  });
  it('spanning years', () => {
    expect(formatEventDates(span('2026-12-30T06:00:00Z', '2027-01-02T06:00:00Z', true))).toBe('Dec 30, 2026 – Jan 2, 2027');
  });
  it('uses the given zone, not the device: Chicago midnight is the previous evening in Honolulu', () => {
    const s = span('2026-12-14T06:00:00Z', '2026-12-16T06:00:00Z', true);
    expect(formatEventDates(s, { tz: 'America/Chicago' })).toBe('Dec 14 – 16, 2026');
    expect(formatEventDates(s, { tz: 'Pacific/Honolulu' })).toBe('Dec 13 – 15, 2026');
  });
  it('defaults to Chicago across DST', () => {
    expect(formatEventDates(span('2026-06-10T05:00:00Z', '2026-06-10T05:00:00Z', true))).toBe('Wed, Jun 10, 2026');
  });
});

describe('formatEventTime', () => {
  it('all day', () => {
    expect(formatEventTime(span('2026-12-14T06:00:00Z', '2026-12-14T06:00:00Z', true))).toBe('All day');
  });
  it('range, with a normal space before AM/PM', () => {
    expect(formatEventTime(span('2026-12-08T15:00:00Z', '2026-12-08T21:00:00Z'))).toBe('9:00 AM – 3:00 PM');
  });
  it('start only when there is no end', () => {
    expect(formatEventTime(span('2026-12-08T15:30:00Z', '2026-12-08T15:30:00Z'))).toBe('9:30 AM');
  });
  it('empty for a multi-day timed span', () => {
    expect(formatEventTime(span('2026-12-08T15:00:00Z', '2026-12-10T21:00:00Z'))).toBe('');
  });
  it('shifts with the zone', () => {
    expect(formatEventTime(span('2026-12-08T15:00:00Z', '2026-12-08T21:00:00Z'), { tz: 'America/Los_Angeles' })).toBe('7:00 AM – 1:00 PM');
  });
});

describe('formatEventWhen', () => {
  it('timed same day', () => {
    expect(formatEventWhen(span('2026-12-08T15:00:00Z', '2026-12-08T21:00:00Z'))).toBe('Tue, Dec 8, 2026 · 9:00 AM – 3:00 PM');
  });
  it('all-day multi-day', () => {
    expect(formatEventWhen(span('2026-12-14T06:00:00Z', '2026-12-16T06:00:00Z', true))).toBe('Dec 14 – 16, 2026 · All day');
  });
  it('timed across days', () => {
    expect(formatEventWhen(span('2026-12-08T15:00:00Z', '2026-12-10T21:00:00Z'))).toBe('Tue, Dec 8, 2026, 9:00 AM – Thu, Dec 10, 2026, 3:00 PM');
  });
  it('uses Chicago wall time for the day: 11 PM Chicago is already tomorrow in UTC', () => {
    expect(formatEventWhen(span('2026-12-09T05:00:00Z', '2026-12-09T05:00:00Z'))).toBe('Tue, Dec 8, 2026 · 11:00 PM');
  });
});

describe('CT label', () => {
  const timed = span('2026-12-08T15:00:00Z', '2026-12-08T21:00:00Z');
  const la = { deviceTz: 'America/Los_Angeles' };
  it('is added to timed events outside Central', () => {
    expect(formatEventTime(timed, la)).toBe('9:00 AM – 3:00 PM CT');
    expect(formatEventWhen(timed, la)).toBe('Tue, Dec 8, 2026 · 9:00 AM – 3:00 PM CT');
    expect(formatEventTime(span('2026-12-08T15:30:00Z', '2026-12-08T15:30:00Z'), la)).toBe('9:30 AM CT');
  });
  it('goes once at the end of a multi-day timed span', () => {
    expect(formatEventWhen(span('2026-12-08T15:00:00Z', '2026-12-10T21:00:00Z'), la)).toBe('Tue, Dec 8, 2026, 9:00 AM – Thu, Dec 10, 2026, 3:00 PM CT');
  });
  it('is not added to all-day dates', () => {
    const allDay = span('2026-12-14T06:00:00Z', '2026-12-16T06:00:00Z', true);
    expect(formatEventWhen(allDay, la)).toBe('Dec 14 – 16, 2026 · All day');
    expect(formatEventDates(allDay, la)).toBe('Dec 14 – 16, 2026');
  });
  it('is left off in Central, including aliases and other Central zones', () => {
    for (const deviceTz of ['America/Chicago', 'US/Central', 'America/Menominee']) {
      expect(formatEventTime(timed, { deviceTz })).toBe('9:00 AM – 3:00 PM');
    }
  });
  it('labels Phoenix (UTC-7 all year) in both Central seasons', () => {
    const june = span('2026-06-10T14:00:00Z', '2026-06-10T14:00:00Z'); // 9:00 AM CDT = 7:00 AM Phoenix
    const phoenix = { deviceTz: 'America/Phoenix' };
    expect(formatEventTime(june, phoenix)).toBe('9:00 AM CT');
    expect(formatEventTime(timed, phoenix)).toBe('9:00 AM – 3:00 PM CT');
  });
  it('compares offsets at the event date: Denver differs from Central in any season', () => {
    expect(formatEventTime(span('2026-06-10T14:00:00Z', '2026-06-10T14:00:00Z'), { deviceTz: 'America/Denver' })).toBe('9:00 AM CT');
  });
  it('does not throw for a zone Intl rejects', () => {
    expect(formatEventTime(timed, { deviceTz: 'Etc/Unknown' })).toBe('9:00 AM – 3:00 PM');
  });
  it('no label when the device zone is not given', () => {
    expect(formatEventTime(timed)).toBe('9:00 AM – 3:00 PM');
  });
  it('the device zone resolves to a zone string', () => {
    expect(typeof deviceTimeZone()).toBe('string');
  });
});

it('eventDateBlock gives the Chicago month and day', () => {
  expect(eventDateBlock(utc('2026-12-14T06:00:00Z'))).toEqual({ month: 'DEC', day: 14 });
  expect(eventDateBlock(utc('2026-12-14T06:00:00Z'), 'Pacific/Honolulu')).toEqual({ month: 'DEC', day: 13 });
});

describe('calendarEventEnded', () => {
  it('timed event ends at its end', () => {
    const e = { end: utc('2026-12-08T21:00:00Z') };
    expect(calendarEventEnded(e, utc('2026-12-08T20:59:00Z'))).toBe(false);
    expect(calendarEventEnded(e, utc('2026-12-08T21:00:00Z'))).toBe(true);
  });
  it('all-day event stays current through its last day', () => {
    const e = { end: utc('2026-12-16T06:00:00Z'), allDay: true };
    expect(calendarEventEnded(e, utc('2026-12-16T18:00:00Z'))).toBe(false);
    expect(calendarEventEnded(e, utc('2026-12-17T06:00:00Z'))).toBe(true);
  });
});

describe('groupByMonth', () => {
  const ev = (iso: string) => ({ start: utc(iso) });
  it('groups consecutive events by Chicago month with long labels', () => {
    const groups = groupByMonth([ev('2026-12-01T12:00:00Z'), ev('2026-12-20T12:00:00Z'), ev('2027-01-05T12:00:00Z')]);
    expect(groups.map((g) => [g.label, g.events.length])).toEqual([['December 2026', 2], ['January 2027', 1]]);
  });
  it('assigns by Chicago month, not UTC: Jan 1 03:00Z is still December in Chicago', () => {
    expect(groupByMonth([ev('2027-01-01T03:00:00Z')])[0].label).toBe('December 2026');
  });
  it('keeps descending order for Past', () => {
    const groups = groupByMonth([ev('2026-12-01T12:00:00Z'), ev('2026-11-01T12:00:00Z')]);
    expect(groups.map((g) => g.label)).toEqual(['December 2026', 'November 2026']);
  });
});

describe('splitCalendarEvents and the query bound', () => {
  const e = (id: string, end: string, allDay?: boolean): CalendarEvent => ({ id, title: id, summary: '', start: utc(end), end: utc(end), allDay });
  it('puts ended events in Past and keeps order', () => {
    const now = utc('2026-12-08T12:00:00Z');
    const { upcoming, past } = splitCalendarEvents([e('a', '2026-12-01T00:00:00Z'), e('b', '2026-12-09T00:00:00Z'), e('c', '2026-12-08T06:00:00Z', true)], now);
    expect(upcoming.map((x) => x.id)).toEqual(['b', 'c']);
    expect(past.map((x) => x.id)).toEqual(['a']);
  });
  it('asks for events that ended no more than 90 days ago', () => {
    expect(CALENDAR_WINDOW_MS).toBe(90 * 86_400_000);
    expect(calendarEndBound(utc('2026-12-08T00:00:00Z'))).toBe(utc('2026-09-09T00:00:00Z'));
  });
});

it('safeHttpsUrl accepts https only', () => {
  expect(safeHttpsUrl('https://example.org/x')).toBe('https://example.org/x');
  expect(safeHttpsUrl('/events')).toBeNull();
  expect(safeHttpsUrl('http://example.org')).toBeNull();
  expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
  expect(safeHttpsUrl(undefined)).toBeNull();
});
