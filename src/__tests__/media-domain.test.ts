import { describe, expect, it } from '@jest/globals';

import { mediaEventLabel, mediaYears, searchMedia, vimeoId, visibleMedia, type Media } from '../domain/media';

const m = (title: string, year: number, extra: Partial<Media> = {}): Media => ({ id: title, title, year, speakerName: 'Speaker', priority: 1, event: 'am', hold: false, ...extra });

describe('media domain', () => {
  it('drops items on hold', () => {
    expect(visibleMedia([m('a', 2024), m('b', 2024, { hold: true })]).map((x) => x.title)).toEqual(['a']);
  });
  it('orders by year descending, then event (am, pc, other), then priority', () => {
    const list = [
      m('2023 am', 2023),
      m('2024 other', 2024, { event: 'misc' }),
      m('2024 pc 2', 2024, { event: 'pc', priority: 2 }),
      m('2024 pc 1', 2024, { event: 'PC ', priority: 1 }),
      m('2024 am', 2024, { event: 'am', priority: 9 }),
      m('2024 none', 2024, { event: '' }),
    ];
    expect(visibleMedia(list).map((x) => x.title)).toEqual(['2024 am', '2024 pc 1', '2024 pc 2', '2024 other', '2024 none', '2023 am']);
  });
  it('lists the years once each, newest first', () => {
    expect(mediaYears([m('a', 2024), m('b', 2026), m('c', 2024), m('d', 2023)])).toEqual([2026, 2024, 2023]);
  });
  it('labels events', () => {
    expect(['am', 'pc', 'misc', undefined].map(mediaEventLabel)).toEqual(['Annual Meeting', "Pastor's Conference", 'Other', 'Other']);
  });
  it('searches title, speaker and year, ignoring case', () => {
    const list = [m('Opening Sermon', 2024, { speakerName: 'Wes Fowler' }), m('Closing', 2023, { speakerName: 'Chris Williams' })];
    expect(searchMedia(list, 'sermon').map((x) => x.title)).toEqual(['Opening Sermon']);
    expect(searchMedia(list, 'WILLIAMS').map((x) => x.title)).toEqual(['Closing']);
    expect(searchMedia(list, '2023').map((x) => x.title)).toEqual(['Closing']);
    expect(searchMedia(list, 'zzz')).toEqual([]);
  });
  it('reads the Vimeo id from a stream link', () => {
    expect(vimeoId('https://player.vimeo.com/external/877626717.m3u8?s=abc')).toBe('877626717');
    expect(vimeoId('https://example.com/x.mp4')).toBe('');
  });
});
