import { describe, expect, it } from '@jest/globals';

import { formatHuntDate, isValidEmail, startErrorKind } from '../domain/passportSignUp';

describe('isValidEmail', () => {
  it('accepts a normal address, trimmed', () => {
    expect(isValidEmail(' pat@example.org ')).toBe(true);
  });
  it.each(['', 'pat', 'pat@', '@example.org', 'pat@example', 'pa t@example.org'])('rejects %j', (v) => {
    expect(isValidEmail(v)).toBe(false);
  });
});

describe('startErrorKind', () => {
  it('says gone when the error carries the hunt-unavailable code', () => {
    expect(startErrorKind({ code: 'hunt-unavailable' })).toBe('gone');
  });
  it.each(['timeout', 'unavailable', 'deadline-exceeded', 'auth/network-request-failed', 'offline'])('says connection for %s', (code) => {
    expect(startErrorKind({ code })).toBe('connection');
  });
  it('says other for anything else', () => {
    expect(startErrorKind({ code: 'permission-denied' })).toBe('other');
    expect(startErrorKind(new Error('boom'))).toBe('other');
  });
});

describe('formatHuntDate', () => {
  it('shows a date-only value as that calendar date, whatever the time zone', () => {
    expect(formatHuntDate('2026-10-27')).toBe('Oct 27, 2026');
  });
  it('shows a full timestamp in the meeting time zone', () => {
    expect(formatHuntDate('2026-10-27T03:00:00Z')).toBe('Oct 26, 2026');
  });
});
