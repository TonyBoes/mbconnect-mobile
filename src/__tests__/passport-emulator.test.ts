import { afterAll, describe, expect, it } from '@jest/globals';
import '../test-support/nodeFetch'; // first: firebase/auth captures the global fetch when it loads
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, terminate, type Firestore } from 'firebase/firestore';

import { createPassportController } from '../data/passportController';
import { createFirestorePassportSource } from '../data/passportSource';
import {
  applyHunts, emptyState, runIdFor, scan, startRun, type Booth, type Hunt, type PassportLocalState,
} from '../domain/passport';
import { sha256Hex } from '../domain/sha256';

// Runs the app's passport writes against the emulators with the security rules on. Skipped unless both are set:
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350 pnpm jest src/__tests__/passport-emulator
// Each test uses fresh anonymous users and its own hunt id; nothing is cleared.
const fsHost = process.env.FIRESTORE_EMULATOR_HOST;
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const emulator = fsHost && authHost ? describe : describe.skip;

const tag = Math.random().toString(36).slice(2, 8);
const dbs: Firestore[] = [];

async function client(name: string) {
  const app = initializeApp({ projectId: 'demo-mbc', apiKey: 'demo-key' }, `passport-${tag}-${name}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${authHost}`, { disableWarnings: true });
  const db = getFirestore(app);
  const [h, p] = fsHost!.split(':');
  connectFirestoreEmulator(db, h, Number(p));
  dbs.push(db);
  const uid = (await signInAnonymously(auth)).user.uid;
  const source = createFirestorePassportSource({ db, auth, signIn: () => signInAnonymously(auth) });
  return { db, uid, source };
}

const huntId = `test-hunt-${tag}`;
const hunt: Hunt = {
  id: huntId, name: 'Test Hunt', description: '', instructions: '', prizeDescription: '', redemptionLocation: '',
  active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '',
};
const booth = (id: string, code: string): Booth => ({ id, name: id, description: '', location: '', codeHash: sha256Hex(code), huntIds: [huntId] });
const booths = [booth(`b1-${tag}`, 'AAAA-AAAA-AAAA-AAAA'), booth(`b2-${tag}`, 'BBBB-BBBB-BBBB-BBBB')];
const attendee = { name: 'Pat Lee', email: 'pat@example.org', churchName: 'Test Church', churchCity: 'Testville', churchOrgId: null };
const now = new Date();

const begin = (uid: string): PassportLocalState =>
  startRun(applyHunts(emptyState(), [hunt], false), { huntId, uid, attendee, booths, shareConsent: false, now });

const memoryStore = (initial: PassportLocalState) => {
  let saved = initial;
  return { load: async () => saved, save: async (s: PassportLocalState) => void (saved = s) };
};

emulator('the passport writes against the emulators with the rules on', () => {
  afterAll(() => Promise.all(dbs.map((d) => terminate(d))));

  it('a run create and update, and a scan create, with the app ids, succeed', async () => {
    const c = await client('a');
    let s = begin(c.uid);
    await c.source.write(s.outbox[0]); // create
    const runId = runIdFor(huntId, c.uid);
    expect((await getDoc(doc(c.db, 'runs', runId))).data()).toMatchObject({ uid: c.uid, huntId, visitedCount: 0, totalBooths: 2, completedAt: null });

    const scanned = scan({ ...s, outbox: [] }, huntId, 'MBCB1:AAAA-AAAA-AAAA-AAAA', now);
    s = scanned.state;
    expect(scanned.result.status).toBe('visited');
    await c.source.write(s.outbox[0]); // scan create
    expect((await getDoc(doc(c.db, 'scans', `${runId}_${booths[0].id}`))).data()).toMatchObject({ uid: c.uid, boothId: booths[0].id });

    const second = scan({ ...s, outbox: [] }, huntId, 'MBCB1:BBBB-BBBB-BBBB-BBBB', now); // completes the hunt: run update
    expect(second.state.outbox.map((i) => i.collection)).toEqual(['scans', 'runs']);
    for (const item of second.state.outbox) await c.source.write(item);
    expect((await getDoc(doc(c.db, 'runs', runId))).data()).toMatchObject({ visitedCount: 2, tier: null });
    expect((await getDoc(doc(c.db, 'runs', runId))).data()?.completedAt).not.toBeNull();
  });

  it('a write for another uid is refused with permission-denied, and the controller keeps it and sends nothing', async () => {
    const mine = await client('b');
    const other = await client('c');
    const foreign = begin(other.uid);
    await expect(mine.source.write(foreign.outbox[0])).rejects.toMatchObject({ code: 'permission-denied' });

    const controller = createPassportController({ source: mine.source, store: memoryStore(foreign) });
    await controller.start();
    await controller.flush('test');
    expect(controller.getState().state.outbox).toHaveLength(1); // uid mismatch: not sent, not dropped
    controller.stop();
    // read with the rules-bypass header (a rules-checked get of a missing run errors, as the rules read resource.data)
    const res = await fetch(`http://${fsHost}/v1/projects/demo-mbc/databases/(default)/documents/runs/${runIdFor(huntId, other.uid)}`, { headers: { Authorization: 'Bearer owner' } });
    expect(res.status).toBe(404);
  });

  it('a run for the right uid that the rules refuse (tampered count) is dropped by the controller', async () => {
    const c = await client('e');
    const good = begin(c.uid);
    const tampered: PassportLocalState = {
      ...good,
      outbox: good.outbox.map((i) => ({ ...i, data: { ...i.data, visitedCount: 5000 } })),
    };
    await expect(c.source.write(tampered.outbox[0])).rejects.toMatchObject({ code: 'permission-denied' });

    const controller = createPassportController({ source: c.source, store: memoryStore(tampered) });
    await controller.start();
    await controller.flush('test');
    expect(controller.getState().state.outbox).toEqual([]);
    controller.stop();
    const res = await fetch(`http://${fsHost}/v1/projects/demo-mbc/databases/(default)/documents/runs/${runIdFor(huntId, c.uid)}`, { headers: { Authorization: 'Bearer owner' } });
    expect(res.status).toBe(404);
  });

  it('the controller sends a started run end to end', async () => {
    const c = await client('d');
    const controller = createPassportController({ source: c.source, store: memoryStore(emptyState()) });
    await controller.start();
    await controller.change(() => begin(c.uid));
    await controller.flush('test');
    controller.stop();
    expect(controller.getState().state.outbox).toEqual([]);
    expect((await getDoc(doc(c.db, 'runs', runIdFor(huntId, c.uid)))).exists()).toBe(true);
  });
});
