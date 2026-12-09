import { describe, expect, it } from '@jest/globals';

import { createPassportController, type PassportSource } from '../data/passportController';
import { createPassportStore } from '../data/passportStore';
import {
  PASSPORT_STORAGE_KEY, applyHunts, emptyState, scan, startRun,
  type Booth, type Hunt, type OutboxItem, type PassportLocalState,
} from '../domain/passport';
import { sha256Hex } from '../domain/sha256';

const hunt: Hunt = {
  id: 'h1', name: 'Hunt One', description: '', instructions: '', prizeDescription: '', redemptionLocation: '',
  active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '',
};
const booth = (id: string, code: string): Booth => ({
  id, name: id, description: '', location: '', codeHash: sha256Hex(code), huntIds: ['h1'],
});
const b1 = booth('b1', 'AAAA-AAAA-AAAA-AAAA');
const b2 = booth('b2', 'BBBB-BBBB-BBBB-BBBB');
const attendee = { name: 'Pat', email: 'p@x.org', churchName: 'C', churchCity: 'T' };
const NOW = new Date('2026-10-26T15:00:00Z');

/** A phone that has started hunt h1 as user u1 (one run in the outbox). */
const started = (booths: Booth[] = [b1, b2]): PassportLocalState =>
  startRun(applyHunts(emptyState(), [hunt], false), { huntId: 'h1', uid: 'u1', attendee, booths, shareConsent: false, now: NOW });

function setup(opts: { saved?: PassportLocalState; writeFails?: (item: OutboxItem, n: number) => unknown; signInFails?: boolean; fetched?: Booth[]; fetchFails?: unknown } = {}) {
  const map = new Map<string, string>();
  if (opts.saved) map.set(PASSPORT_STORAGE_KEY, JSON.stringify(opts.saved));
  const kv = { getItem: async (k: string) => map.get(k) ?? null, setItem: async (k: string, v: string) => void map.set(k, v), removeItem: async (k: string) => void map.delete(k) };
  const t = { now: Date.parse('2026-10-26T15:00:00Z') };
  const log = { written: [] as string[], attempts: 0, huntsOpen: 0, boothsOpen: 0, huntsClosed: 0, boothsClosed: 0, signIns: 0 };
  let pushHunts: (s: { hunts: Hunt[]; fromCache: boolean }) => void = () => {};
  let pushBooths: (s: { booths: Booth[]; fromCache: boolean }) => void = () => {};
  const source: PassportSource = {
    async fetchBooths() { if (opts.fetchFails) throw opts.fetchFails; return opts.fetched ?? [b1, b2]; },
    watchHunts(cb) { log.huntsOpen++; pushHunts = cb; return () => void log.huntsClosed++; },
    watchBooths(cb) { log.boothsOpen++; pushBooths = cb; return () => void log.boothsClosed++; },
    async ensureSignedIn() { log.signIns++; if (opts.signInFails) throw new Error('offline'); return 'u1'; },
    async write(item) {
      log.attempts++;
      const err = opts.writeFails?.(item, log.attempts);
      if (err) throw err;
      log.written.push(item.docId);
    },
  };
  const controller = createPassportController({ source, store: createPassportStore(kv), now: () => t.now });
  const saved = () => JSON.parse(map.get(PASSPORT_STORAGE_KEY)!) as PassportLocalState;
  return { controller, log, t, saved, hunts: (s: Hunt[], fromCache = false) => pushHunts({ hunts: s, fromCache }), booths: (s: Booth[]) => pushBooths({ booths: s, fromCache: false }) };
}
const settle = () => new Promise((r) => setTimeout(r, 0));
const transient = { code: 'unavailable' };
const denied = { code: 'permission-denied' };

describe('passport controller: listeners', () => {
  it('loads the saved state and listens for hunts, but not for booths until a run exists', async () => {
    const t = setup();
    await t.controller.start();
    expect(t.log).toMatchObject({ huntsOpen: 1, boothsOpen: 0 });
    expect(t.controller.getState().loaded).toBe(true);
  });

  it('listens for booths at start when a run is saved', async () => {
    const t = setup({ saved: started() });
    await t.controller.start();
    expect(t.log).toMatchObject({ huntsOpen: 1, boothsOpen: 1 });
  });

  it('opens the booths listener when a run is started', async () => {
    const t = setup();
    await t.controller.start();
    await t.controller.change(() => started());
    expect(t.log.boothsOpen).toBe(1);
  });

  it('keeps the published hunts and saves them for offline', async () => {
    const t = setup();
    await t.controller.start();
    t.hunts([hunt]);
    await settle();
    expect(t.controller.getState().state.availableHunts).toEqual([hunt]);
    expect(t.saved().availableHunts).toEqual([hunt]);
  });

  it('closes both listeners in the background and reopens them on resume', async () => {
    const t = setup({ saved: started() });
    await t.controller.start();
    t.controller.pause();
    expect(t.log).toMatchObject({ huntsClosed: 1, boothsClosed: 1 });
    t.controller.resume();
    expect(t.log).toMatchObject({ huntsOpen: 2, boothsOpen: 2 });
    t.controller.resume(); // already open: no second listener
    expect(t.log).toMatchObject({ huntsOpen: 2, boothsOpen: 2 });
  });

  it('a pause while the saved state is still loading leaves no listener open', async () => {
    const t = setup({ saved: started() });
    const starting = t.controller.start();
    t.controller.pause();
    await starting;
    expect(t.log.huntsOpen).toBe(t.log.huntsClosed);
  });

  it('a booth list that completes the hunt latches it, saves it and sends the run', async () => {
    let s = started([b1, b2]);
    s = scan(s, 'h1', 'MBCB1:AAAA-AAAA-AAAA-AAAA', NOW).state; // b1 visited, b2 not
    const t = setup({ saved: { ...s, outbox: [] } });
    await t.controller.start();
    t.booths([b1]); // b2 removed: every remaining booth is visited
    await settle();
    expect(t.saved().hunts.h1.completedAt).not.toBeNull();
    expect(t.log.written).toEqual(['h1_u1']);
  });
});

describe('passport controller: sending', () => {
  it('sends after each change, run before scans, and empties the outbox', async () => {
    const t = setup();
    await t.controller.start();
    await t.controller.change(() => started());
    await t.controller.change((s) => scan(s, 'h1', 'MBCB1:AAAA-AAAA-AAAA-AAAA', NOW).state);
    await settle();
    expect(t.log.written).toEqual(['h1_u1', 'h1_u1_b1']);
    expect(t.controller.getState().state.outbox).toEqual([]);
    expect(t.saved().outbox).toEqual([]);
  });

  it('flushes when a screen asks (the hub, hunt and completion screens opening)', async () => {
    const t = setup({ saved: started(), writeFails: (_i, n) => (n === 1 ? transient : null) });
    await t.controller.start();
    await settle();
    expect(t.log.written).toEqual([]);
    t.t.now += 5000;
    await t.controller.flush('open');
    expect(t.log.written).toEqual(['h1_u1']);
  });

  it('flushes on resume', async () => {
    const t = setup({ saved: started(), signInFails: true });
    await t.controller.start();
    await settle();
    expect(t.log.written).toEqual([]);
    t.controller.pause();
    t.controller.resume();
    await settle();
    expect(t.log.signIns).toBe(2); // tried again on resume
  });

  it('flushes when the server answers a listener after being offline', async () => {
    let fail = true;
    const t = setup({ saved: started(), writeFails: () => (fail ? transient : null) });
    await t.controller.start();
    await settle();
    expect(t.controller.getState().state.outbox).toHaveLength(1);
    fail = false;
    t.t.now += 5000;
    t.hunts([hunt], true); // a cache-only answer is not "back online"
    await settle();
    expect(t.log.written).toEqual([]);
    t.hunts([hunt], false);
    await settle();
    expect(t.log.written).toEqual(['h1_u1']);
  });

  it('skips an item until its backoff has passed (5 s, doubling)', async () => {
    const t = setup({ saved: started(), writeFails: () => transient });
    await t.controller.start();
    await settle();
    expect(t.log.attempts).toBe(1);
    t.t.now += 4000;
    await t.controller.flush('open');
    expect(t.log.attempts).toBe(1);
    t.t.now += 1000;
    await t.controller.flush('open');
    expect(t.log.attempts).toBe(2);
    t.t.now += 9000; // second failure waits 10 s
    await t.controller.flush('open');
    expect(t.log.attempts).toBe(2);
    expect(t.controller.getState().state.outbox[0]).toMatchObject({ attempts: 2 });
  });

  it('a transient error stops the loop: later items are not tried', async () => {
    const t = setup({ writeFails: () => transient });
    await t.controller.start();
    await t.controller.change(() => scan(started(), 'h1', 'MBCB1:AAAA-AAAA-AAAA-AAAA', NOW).state);
    await settle();
    expect(t.log.attempts).toBe(1);
    expect(t.controller.getState().state.outbox).toHaveLength(2);
  });

  it('drops an item the server will never accept and carries on with the rest', async () => {
    const t = setup({ writeFails: (item) => (item.collection === 'runs' ? denied : null) });
    await t.controller.start();
    await t.controller.change(() => scan(started(), 'h1', 'MBCB1:AAAA-AAAA-AAAA-AAAA', NOW).state);
    await settle();
    expect(t.log.written).toEqual(['h1_u1_b1']);
    expect(t.controller.getState().state.outbox).toEqual([]);
  });

  it('when sign-in fails nothing is written and nothing is counted as a failed attempt', async () => {
    const t = setup({ signInFails: true });
    await t.controller.start();
    await t.controller.change(() => started());
    await settle();
    expect(t.log.attempts).toBe(0);
    expect(t.controller.getState().state.outbox[0]).toMatchObject({ attempts: 0, lastAttemptAt: null });
  });

  it('keeps an item changed while its write was in flight', async () => {
    let release: () => void = () => {};
    const t = setup();
    const slow: PassportSource = {
      fetchBooths: async () => [], watchHunts: () => () => {}, watchBooths: () => () => {},
      ensureSignedIn: async () => 'u1',
      write: () => new Promise<void>((r) => (release = r)),
    };
    const map = new Map<string, string>();
    const c = createPassportController({ source: slow, store: createPassportStore({ getItem: async (k) => map.get(k) ?? null, setItem: async (k, v) => void map.set(k, v), removeItem: async () => undefined }), now: () => t.t.now });
    await c.start();
    await c.change(() => started());
    await settle();
    await c.change((s) => ({ ...s, outbox: s.outbox.map((i) => ({ ...i, data: { ...(i.data as object), name: 'Pat 2' } as OutboxItem['data'] })) }));
    release();
    await settle();
    expect(c.getState().state.outbox).toHaveLength(1);
  });

  it('stop closes the listeners', async () => {
    const t = setup({ saved: started() });
    await t.controller.start();
    t.controller.stop();
    expect(t.log).toMatchObject({ huntsClosed: 1, boothsClosed: 1 });
  });
});

describe('passport controller: startHunt', () => {
  const withHunt = () => setup({ saved: applyHunts(emptyState(), [hunt], false) });

  it('signs in, fetches the booths and saves the run with a queued run write', async () => {
    const t = withHunt();
    await t.controller.start();
    await t.controller.startHunt('h1', attendee, false);
    const s = t.controller.getState().state;
    expect(s.uid).toBe('u1');
    expect(s.hunts.h1.booths.map((b) => b.id)).toEqual(['b1', 'b2']);
    expect(s.attendee?.name).toBe('Pat');
    await settle();
    expect(t.log.written).toEqual(['h1_u1']);
  });

  it('refuses a hunt that is not published, with the hunt-unavailable code', async () => {
    const t = setup();
    await t.controller.start();
    await expect(t.controller.startHunt('h1', attendee, false)).rejects.toMatchObject({ code: 'hunt-unavailable' });
  });

  it('changes nothing when sign-in fails or the booths cannot be fetched', async () => {
    const a = setup({ saved: applyHunts(emptyState(), [hunt], false), signInFails: true });
    await a.controller.start();
    await expect(a.controller.startHunt('h1', attendee, false)).rejects.toThrow();
    expect(a.controller.getState().state.hunts).toEqual({});
    const b = setup({ saved: applyHunts(emptyState(), [hunt], false), fetchFails: { code: 'unavailable' } });
    await b.controller.start();
    await expect(b.controller.startHunt('h1', attendee, false)).rejects.toMatchObject({ code: 'unavailable' });
    expect(b.controller.getState().state.hunts).toEqual({});
  });

  it('is a no-op when the hunt already has a run', async () => {
    const t = setup({ saved: started() });
    await t.controller.start();
    await settle();
    const before = t.controller.getState().state;
    await t.controller.startHunt('h1', attendee, false);
    expect(t.controller.getState().state).toBe(before);
    expect(t.log.signIns).toBe(1); // only the start-up flush
  });
});
