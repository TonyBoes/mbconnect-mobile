import { describe, expect, it } from '@jest/globals';

import { assertCooldownElapsed, CooldownError, friendlySubmitError, TimeoutError } from '../domain/baptismSend';

describe('baptism send messages', () => {
  it('offline, timeout and unavailable all say you need a connection', () => {
    const offline = 'You need an internet connection to send this update.';
    expect(friendlySubmitError(new TimeoutError())).toBe(offline);
    expect(friendlySubmitError(Object.assign(new Error('x'), { code: 'unavailable' }))).toBe(offline);
    expect(friendlySubmitError(Object.assign(new Error('x'), { code: 'auth/network-request-failed' }))).toBe(offline);
  });

  it('anything else is the generic message, with no raw Firebase text', () => {
    expect(friendlySubmitError(Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' }))).toBe("We couldn't send your update. Please try again.");
    expect(friendlySubmitError('weird')).toBe("We couldn't send your update. Please try again.");
  });

  it('cooldown names the minutes left, rounded up, singular at one', () => {
    const at = 1_000_000_000_000;
    let msg = '';
    try { assertCooldownElapsed(at, at + 9 * 60_000 + 30_000); } catch (e) { msg = friendlySubmitError(e); }
    expect(msg).toBe('You just sent an update. Please wait about 1 minute before sending another.');
    try { assertCooldownElapsed(at, at + 60_000); } catch (e) { msg = friendlySubmitError(e); }
    expect(msg).toBe('You just sent an update. Please wait about 9 minutes before sending another.');
    expect(() => assertCooldownElapsed(at, at + 10 * 60_000)).not.toThrow();
    expect(() => assertCooldownElapsed(null)).not.toThrow();
    expect(new CooldownError(2).minutesRemaining).toBe(2);
  });
});
