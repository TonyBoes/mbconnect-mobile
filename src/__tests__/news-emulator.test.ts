import { afterAll, describe, expect, it, jest } from '@jest/globals';
import { collection, getDocs, getFirestore, query, terminate, where } from 'firebase/firestore';

import type { NewsQuery, NewsSnapshot } from '../data/newsController';
import { newsBound } from '../domain/news';

// Runs the app's real news queries against the Firestore emulator with the rules loaded (firestore.rules, copied
// from mbc-app) and the seed written (scripts/seed/seed.mjs). Skipped unless FIRESTORE_EMULATOR_HOST is set:
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 pnpm jest src/__tests__/news-emulator
const host = process.env.FIRESTORE_EMULATOR_HOST;
const emulator = host ? describe : describe.skip;

jest.mock('../data/firebase', () => {
  const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
  if (!emulatorHost) return { getDb: () => null };
  const [h, p] = emulatorHost.split(':');
  const app = jest.requireActual<typeof import('firebase/app')>('firebase/app');
  const fs = jest.requireActual<typeof import('firebase/firestore')>('firebase/firestore');
  const db = fs.getFirestore(app.initializeApp({ projectId: 'demo-mbc' }, 'news-emulator-test'));
  fs.connectFirestoreEmulator(db, h, Number(p));
  return { getDb: () => db };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getDb } = require('../data/firebase') as { getDb: () => ReturnType<typeof getFirestore> };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { firestoreNewsSource } = require('../data/newsSource') as typeof import('../data/newsSource');

const first = (q: NewsQuery, bound: number) =>
  new Promise<NewsSnapshot>((resolve, reject) => {
    const stop = firestoreNewsSource.listen(
      q,
      bound,
      (s) => {
        if (!s.fromCache) {
          stop();
          resolve(s);
        }
      },
      (e) => reject(Object.assign(new Error(e.code), e)),
    );
  });

emulator('news queries against the emulator with the rules on', () => {
  const bound = newsBound(Date.now())!;
  afterAll(() => terminate(getDb()));
  const ids = (s: NewsSnapshot) => s.items.map((n) => n.id);

  it('refuses an unbounded news query', async () => {
    await expect(getDocs(collection(getDb(), 'news'))).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(getDocs(query(collection(getDb(), 'news'), where('category', '==', 'events')))).rejects.toMatchObject({ code: 'permission-denied' });
  });

  it('accepts the app\'s bounded recent query: newest 30, no scheduled story', async () => {
    const recent = await first({ kind: 'recent' }, bound);
    expect(recent.items).toHaveLength(30);
    expect(ids(recent)).not.toContain('seed-news-scheduled');
    expect(ids(recent)).not.toContain('seed-news-pinned-old');
  });

  it('accepts the pinned query and reaches the old pinned story', async () => {
    expect(ids(await first({ kind: 'pinned' }, bound))).toContain('seed-news-pinned-old');
  });

  it('accepts a bounded category query and reaches a story the main 30 cut off', async () => {
    const missions = await first({ kind: 'category', id: 'missions' }, bound);
    expect(missions.items.length).toBeGreaterThan(0);
    expect(missions.items.every((n) => n.category === 'missions')).toBe(true);
    expect(ids(missions)).toContain('seed-news-31');
  });

  it('converts a story to the app shape (times in ms, link fields)', async () => {
    const pinned = (await first({ kind: 'pinned' }, bound)).items.find((n) => n.id === 'seed-news-pinned-old')!;
    expect(typeof pinned.publishAt).toBe('number');
    expect(pinned).toMatchObject({ pinned: true, link: 'https://mobaptist.org/give', linkLabel: 'Give now' });
  });
});
