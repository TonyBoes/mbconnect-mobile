import { describe, expect, it } from '@jest/globals';

import { chicagoDate, isMeetingSeason, meetingWindow, modeFor } from '../domain/appMode';

const DATES = { meetingStart: '2026-10-26', meetingEnd: '2026-10-27' };
// Chicago is UTC-5 (CDT) until 1 Nov 2026, then UTC-6 (CST).
const at = (iso: string) => new Date(iso);

describe('chicagoDate', () => {
  it('is the Chicago date, not the UTC one', () => {
    expect(chicagoDate(at('2026-10-24T03:00:00Z'))).toBe('2026-10-23');
    expect(chicagoDate(at('2026-10-24T05:00:00Z'))).toBe('2026-10-24');
  });
});

describe('meetingWindow', () => {
  it('runs from the Saturday before to the Thursday after (2026: Sat 24 Oct to Thu 29 Oct)', () => {
    expect(meetingWindow('2026-10-26', '2026-10-27')).toEqual({ from: '2026-10-24', to: '2026-10-29' });
  });

  it('keeps a Saturday start and a Thursday end as they are', () => {
    expect(meetingWindow('2026-10-24', '2026-10-29')).toEqual({ from: '2026-10-24', to: '2026-10-29' });
  });

  it('moves a Sunday start back a day and a Friday end on to the next Thursday', () => {
    expect(meetingWindow('2026-10-25', '2026-10-30')).toEqual({ from: '2026-10-24', to: '2026-11-05' });
  });

  it('crosses the DST weekend and a year boundary', () => {
    expect(meetingWindow('2026-11-02', '2026-11-03')).toEqual({ from: '2026-10-31', to: '2026-11-05' });
    expect(meetingWindow('2026-12-30', '2027-01-01')).toEqual({ from: '2026-12-26', to: '2027-01-07' });
  });

  it('is null for missing, malformed, impossible or reversed dates', () => {
    expect(meetingWindow(undefined, '2026-10-27')).toBeNull();
    expect(meetingWindow('2026-10-26', undefined)).toBeNull();
    expect(meetingWindow('10/26/2026', '2026-10-27')).toBeNull();
    expect(meetingWindow('2026-02-31', '2026-03-02')).toBeNull();
    expect(meetingWindow('2026-10-27', '2026-10-26')).toBeNull();
  });
});

describe('modeFor', () => {
  it('includes Sat 24 Oct and Thu 29 Oct, by Chicago time', () => {
    expect(modeFor(DATES, at('2026-10-24T04:59:00Z'))).toBe('yearRound'); // Fri 23 Oct 23:59
    expect(modeFor(DATES, at('2026-10-24T05:00:00Z'))).toBe('meeting'); // Sat 24 Oct 00:00
    expect(modeFor(DATES, at('2026-10-30T04:59:00Z'))).toBe('meeting'); // Thu 29 Oct 23:59
    expect(modeFor(DATES, at('2026-10-30T05:00:00Z'))).toBe('yearRound'); // Fri 30 Oct 00:00
  });

  it('is meeting mode on the meeting days themselves', () => {
    expect(modeFor(DATES, at('2026-10-26T17:00:00Z'))).toBe('meeting');
  });

  it('lets the override win in both directions', () => {
    expect(modeFor({ ...DATES, appMode: 'meeting' }, at('2026-12-07T12:00:00Z'))).toBe('meeting');
    expect(modeFor({ ...DATES, appMode: 'yearRound' }, at('2026-10-26T17:00:00Z'))).toBe('yearRound');
  });

  it('treats auto, missing and unknown override values as auto', () => {
    expect(modeFor({ ...DATES, appMode: 'auto' }, at('2026-10-26T17:00:00Z'))).toBe('meeting');
    expect(modeFor(DATES, at('2026-10-26T17:00:00Z'))).toBe('meeting');
    expect(modeFor({ ...DATES, appMode: 'bogus' as never }, at('2026-10-26T17:00:00Z'))).toBe('meeting');
  });

  it('is year-round when the dates are missing or invalid', () => {
    expect(modeFor({}, at('2026-10-26T17:00:00Z'))).toBe('yearRound');
    expect(modeFor({ meetingStart: 'soon', meetingEnd: '2026-10-27' }, at('2026-10-26T17:00:00Z'))).toBe('yearRound');
  });
});

describe('isMeetingSeason', () => {
  it('covers October and November in Chicago', () => {
    expect(isMeetingSeason(at('2026-10-01T05:00:00Z'))).toBe(true);
    expect(isMeetingSeason(at('2026-10-01T04:59:00Z'))).toBe(false);
    expect(isMeetingSeason(at('2026-12-01T05:59:00Z'))).toBe(true);
    expect(isMeetingSeason(at('2026-12-01T06:00:00Z'))).toBe(false);
  });
});
