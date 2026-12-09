import { describe, expect, it, jest } from '@jest/globals';

// Offline, Firestore's getDocs answers "no documents" from the device instead of failing, which would overwrite the
// saved menu buttons or calendar with an empty list. The one-shot sources must fail instead, so the cache stands.
const mockOffline = Object.assign(new Error('offline'), { code: 'unavailable' });
jest.mock('firebase/firestore', () => ({
  collection: () => ({}),
  query: () => ({}),
  where: () => ({}),
  Timestamp: { fromMillis: (n: number) => n },
  getDocs: async () => ({ size: 0, docs: [], metadata: { fromCache: true } }),
  getDocsFromServer: async () => {
    throw mockOffline;
  },
}));
jest.mock('../data/firebase', () => ({ getDb: () => ({}) }));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { firestoreMenuButtonsSource } = require('../data/menuButtonsSource') as typeof import('../data/menuButtonsSource');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { firestoreCalendarSource } = require('../data/calendarSource') as typeof import('../data/calendarSource');

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { firestoreBulletinsSource } = require('../data/bulletinsSource') as typeof import('../data/bulletinsSource');

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { firestoreMediaSource } = require('../data/mediaSource') as typeof import('../data/mediaSource');

describe('one-shot fetches while offline', () => {
  it('menu buttons fail rather than answer with an empty list', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(firestoreMenuButtonsSource.fetch()).rejects.toBe(mockOffline);
  });
  it('calendar fails rather than answers with an empty list', async () => {
    await expect(firestoreCalendarSource.fetch()).rejects.toBe(mockOffline);
  });
  it('bulletins fail rather than answer with an empty list', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(firestoreBulletinsSource.fetch()).rejects.toBe(mockOffline);
  });
  it('media fails rather than answers with an empty list', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(firestoreMediaSource.fetch()).rejects.toBe(mockOffline);
  });
});
