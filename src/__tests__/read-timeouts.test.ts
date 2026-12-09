import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { createChurchList } from '../data/churchesController';
import { firestoreChurchesSource } from '../data/churchesSource';
import { fetchTotals } from '../data/totalsSource';
import { TimeoutError } from '../domain/baptismSend';

// A Firestore read that never answers (offline with no cache, a stalled connection).
jest.mock('firebase/firestore', () => ({
  collection: () => ({}),
  doc: () => ({}),
  getDocsFromServer: () => new Promise(() => {}),
  getDocFromServer: () => new Promise(() => {}),
}));
jest.mock('../data/firebase', () => ({ getDb: () => ({}) }));
jest.mock('../data/diagnostics', () => ({ countReads: () => {}, reportFirestoreError: () => {} }));


beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('baptisms reads give up after 15 seconds', () => {
  it('the totals read rejects with a timeout', async () => {
    const result = expect(fetchTotals('9001', 2026)).rejects.toBeInstanceOf(TimeoutError);
    await jest.advanceTimersByTimeAsync(15000);
    await result;
  });

  it('the churches read rejects with a timeout, and the next load starts a fresh read', async () => {
    const store = new Map<string, unknown>();
    const cache = { get: async (k: string) => (store.get(k) as never) ?? null, set: async (k: string, v: unknown) => void store.set(k, { value: v, fetchedAt: Date.now() }) };
    let reads = 0;
    const source = { fetch: () => (reads++, firestoreChurchesSource.fetch()) };
    const list = createChurchList({ source, cache: cache as never });
    const first = expect(list.load()).rejects.toBeInstanceOf(TimeoutError);
    await jest.advanceTimersByTimeAsync(15000);
    await first;
    const second = expect(list.load()).rejects.toBeInstanceOf(TimeoutError); // in-flight state was cleared
    await jest.advanceTimersByTimeAsync(15000);
    await second;
    expect(reads).toBe(2);
  });
});
