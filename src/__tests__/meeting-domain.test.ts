import { describe, expect, it } from '@jest/globals';

import { splitEvents, type EventItem } from '../domain/events';
import { searchSchedule, type ScheduleItem } from '../domain/schedule';
import { sortSponsors, sponsors } from '../data/sponsors';

const item = (title: string, detail: string, event: 'am' | 'pc' = 'am', session = 1): ScheduleItem => ({ title, detail, time: '', icon: 'person', event, session });

describe('schedule search', () => {
  const rows = [
    item('Executive Director Address', 'Dr. Wes Fowler'),
    item('Worship', 'First Arnold Worship Team', 'pc', 2),
    item('Benediction', 'Brian Jump', 'am', 4),
  ];

  it('matches the title or the detail, ignoring case, across Annual Meeting and Pastors\' Conference', () => {
    expect(searchSchedule(rows, 'worship').map((r) => r.title)).toEqual(['Worship']);
    expect(searchSchedule(rows, 'FOWLER').map((r) => r.title)).toEqual(['Executive Director Address']);
    expect(searchSchedule(rows, 'r').length).toBe(3);
  });

  it('shows nothing for an empty or blank-free query with no match', () => {
    expect(searchSchedule(rows, '')).toEqual([]);
    expect(searchSchedule(rows, 'zzz')).toEqual([]);
  });
});

describe('events past split', () => {
  const at = (title: string, datetime: string, type = 'open'): EventItem => ({ title, datetime, type, day: 'Monday', date: 'October 26', time: '' });
  const now = new Date('2026-10-26T12:00').getTime();

  it('keeps an event upcoming until it started more than 30 minutes ago', () => {
    const { upcoming, past } = splitEvents([at('exactly 30', '2026-10-26T11:30'), at('31 ago', '2026-10-26T11:29'), at('later', '2026-10-26T13:00')], now);
    expect(upcoming.map((e) => e.title)).toEqual(['exactly 30', 'later']);
    expect(past.map((e) => e.title)).toEqual(['31 ago']);
  });

  it('sorts by start time and keeps the file order for events at the same time', () => {
    const { upcoming } = splitEvents([at('b', '2026-10-27T09:00'), at('a1', '2026-10-26T13:00'), at('a2', '2026-10-26T13:00')], now);
    expect(upcoming.map((e) => e.title)).toEqual(['a1', 'a2', 'b']);
  });
});

describe('sponsor sort', () => {
  it('orders Platinum, Gold, Silver, Emerald, then by name', () => {
    const s = (name: string, level: 'Platinum' | 'Gold' | 'Silver' | 'Emerald') => ({ name, level });
    const out = sortSponsors([s('Zed', 'Emerald'), s('Beta', 'Gold'), s('Alpha', 'Silver'), s('Gamma', 'Gold'), s('Omega', 'Platinum'), s('Able', 'Gold')]);
    expect(out.map((x) => x.name)).toEqual(['Omega', 'Able', 'Beta', 'Gamma', 'Alpha', 'Zed']);
  });

  it('the bundled list is already in that order', () => {
    expect(sortSponsors(sponsors).map((x) => x.name)).toEqual(sponsors.map((x) => x.name));
  });
});
