import { describe, expect, it, jest } from '@jest/globals';

// Each collection that carries a picture hands its `<field>Alt` text through to the domain object.
const mockDocs: Record<string, { id: string; data: () => Record<string, unknown> }[]> = {};
jest.mock('firebase/firestore', () => {
  class Timestamp {
    m: number;
    constructor(n: number) { this.m = n; }
    toMillis() { return this.m; }
    static fromMillis(n: number) { return new Timestamp(n); }
  }
  const snap = (name: string) => ({ docs: mockDocs[name] ?? [], size: (mockDocs[name] ?? []).length, metadata: { fromCache: false } });
  return {
    Timestamp,
    collection: (_db: unknown, name: string) => ({ name }),
    query: (c: { name: string }) => c,
    where: () => ({}),
    orderBy: () => ({}),
    limit: () => ({}),
    getDocsFromServer: async (c: { name: string }) => snap(c.name),
    getDocs: async (c: { name: string }) => snap(c.name),
    onSnapshot: (c: { name: string }, _o: unknown, cb: (s: unknown) => void) => {
      cb(snap(c.name));
      return () => {};
    },
  };
});
jest.mock('../data/firebase', () => ({ getDb: () => ({}) }));
jest.mock('../data/diagnostics', () => ({ countReads: () => {}, listenerReads: () => () => {}, reportFirestoreError: () => {} }));

const put = (name: string, id: string, data: Record<string, unknown>) => (mockDocs[name] = [{ id, data: () => data }]);

describe('picture descriptions through the sources', () => {
  it('news', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { firestoreNewsSource } = require('../data/newsSource') as typeof import('../data/newsSource');
    put('news', 'n1', { title: 't', image: 'https://i/x.jpg', imageAlt: 'Alt news' });
    let got: unknown;
    firestoreNewsSource.listen({ kind: 'recent' }, 0, (s) => (got = s.items[0]), () => {});
    expect(got).toMatchObject({ imageAlt: 'Alt news' });
    put('news', 'n2', { title: 't' });
    firestoreNewsSource.listen({ kind: 'recent' }, 0, (s) => (got = s.items[0]), () => {});
    expect((got as { imageAlt?: string }).imageAlt).toBeUndefined();
  });
  it('newsCategories', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { firestoreNewsSource } = require('../data/newsSource') as typeof import('../data/newsSource');
    put('newsCategories', 'c1', { name: 'C', image: 'https://i/c.jpg', imageAlt: 'Alt cat' });
    let got: unknown;
    firestoreNewsSource.listenCategories((s) => (got = s.categories[0]), () => {});
    expect(got).toMatchObject({ imageAlt: 'Alt cat' });
    put('newsCategories', 'c2', { name: 'C' });
    firestoreNewsSource.listenCategories((s) => (got = s.categories[0]), () => {});
    expect((got as { imageAlt?: string }).imageAlt).toBeUndefined();
  });
  it('calendarEvents', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { firestoreCalendarSource } = require('../data/calendarSource') as typeof import('../data/calendarSource');
    put('calendarEvents', 'e1', { title: 't', image: 'https://i/e.jpg', imageAlt: 'Alt event' });
    expect((await firestoreCalendarSource.fetch())[0]).toMatchObject({ imageAlt: 'Alt event' });
    put('calendarEvents', 'e2', { title: 't' });
    expect((await firestoreCalendarSource.fetch())[0].imageAlt).toBeUndefined();
  });
  it('menuButtons', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { firestoreMenuButtonsSource } = require('../data/menuButtonsSource') as typeof import('../data/menuButtonsSource');
    put('menuButtons', 'm1', { label: 'L', image: 'https://i/m.jpg', imageAlt: 'Alt menu' });
    expect((await firestoreMenuButtonsSource.fetch())[0]).toMatchObject({ imageAlt: 'Alt menu' });
    put('menuButtons', 'm2', { label: 'L' });
    expect((await firestoreMenuButtonsSource.fetch())[0].imageAlt).toBeUndefined();
  });
  it('media (thumbAlt)', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { firestoreMediaSource } = require('../data/mediaSource') as typeof import('../data/mediaSource');
    put('media', 'm1', { title: 'T', thumb: 'https://i/t.jpg', thumbAlt: 'Alt media' });
    expect((await firestoreMediaSource.fetch())[0]).toMatchObject({ thumbAlt: 'Alt media' });
    put('media', 'm2', { title: 'T' });
    expect((await firestoreMediaSource.fetch())[0].thumbAlt).toBeUndefined();
  });
  it('alerts (thumbAlt)', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { firestoreAlertsSource } = require('../data/alertsSource') as typeof import('../data/alertsSource');
    put('alerts', 'a1', { title: 'A', thumb: 'https://i/a.jpg', thumbAlt: 'Alt alert' });
    let got: unknown;
    firestoreAlertsSource.subscribe((s) => (got = s.alerts[0]));
    expect(got).toMatchObject({ thumbAlt: 'Alt alert' });
  });
  it('booths and hunts (imageAlt)', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createFirestorePassportSource } = require('../data/passportSource') as typeof import('../data/passportSource');
    const src = createFirestorePassportSource({ db: {} as never, auth: {} as never, signIn: async () => ({ user: { uid: 'u' } }) });
    put('booths', 'b1', { name: 'B', image: 'https://i/b.jpg', imageAlt: 'Alt booth' });
    put('hunts', 'h1', { name: 'H', image: 'https://i/h.jpg', imageAlt: 'Alt hunt' });
    let booth: unknown;
    let hunt: unknown;
    src.watchBooths((s) => (booth = s.booths[0]));
    src.watchHunts((s) => (hunt = s.hunts[0]));
    expect(booth).toMatchObject({ imageAlt: 'Alt booth' });
    expect(hunt).toMatchObject({ imageAlt: 'Alt hunt' });
  });
});
