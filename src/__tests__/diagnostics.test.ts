import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { listenerReads, readCounts, reportFirestoreError, resetReadCounts, countReads } from '../data/diagnostics';

afterEach(() => {
  resetReadCounts();
  jest.restoreAllMocks();
});

describe('dev read counter', () => {
  it('adds up documents the server returned, per label, and ignores cache answers and empty changes', () => {
    countReads('alerts', 3, false);
    countReads('alerts', 2, false);
    countReads('news.recent', 30, false);
    countReads('alerts', 3, true); // from the device: not a billed read
    expect(readCounts()).toEqual({ total: 35, byLabel: { alerts: 5, 'news.recent': 30 } });
  });
});

describe('per-listener counting', () => {
  it('bills the whole first server answer, then only the changes', () => {
    const count = listenerReads('news.recent');
    const snap = (size: number, changes: number, fromCache: boolean) => ({ size, docChanges: () => new Array(changes), metadata: { fromCache } });
    count(snap(30, 30, true)); // memory held the docs: nothing billed
    count(snap(30, 0, false)); // server confirms: billed in full
    count(snap(31, 1, false)); // one new story
    expect(readCounts()).toEqual({ total: 31, byLabel: { 'news.recent': 31 } });
  });
});

describe('Firestore errors', () => {
  it('stays quiet when the backend is simply unreachable', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    reportFirestoreError('alerts', { code: 'unavailable' });
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('warns, naming the listener, for anything else (a refusal, a missing index)', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    reportFirestoreError('news.recent', { code: 'permission-denied', message: 'nope' });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('news.recent'), expect.stringContaining('permission-denied'));
  });

  it('words a one-time read as a read, not a listener', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    reportFirestoreError('redemption', { code: 'timeout' }, 'read');
    expect(warn).toHaveBeenCalledWith('Firestore read "redemption" failed:', 'timeout');
  });
});
