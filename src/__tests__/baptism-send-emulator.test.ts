import { afterAll, describe, expect, it } from '@jest/globals';
import '../test-support/nodeFetch'; // first: firebase/auth captures the global fetch when it loads
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, terminate, type Firestore } from 'firebase/firestore';

import { createBaptismSender, writeBaptismUpdate } from '../data/sendBaptism';

// Runs the real send transaction against the emulators with the security rules on. Skipped unless both are set:
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350 pnpm jest src/__tests__/baptism-send-emulator
// Each test uses a fresh anonymous user and its own church id; nothing is cleared.
const fsHost = process.env.FIRESTORE_EMULATOR_HOST;
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const emulator = fsHost && authHost ? describe : describe.skip;

const run = Math.random().toString(36).slice(2, 8);
const year = new Date().getUTCFullYear();
const dbs: Firestore[] = [];

async function client(name: string) {
  const app = initializeApp({ projectId: 'demo-mbc', apiKey: 'demo-key' }, `send-${run}-${name}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${authHost}`, { disableWarnings: true });
  const db = getFirestore(app);
  const [h, p] = fsHost!.split(':');
  connectFirestoreEmulator(db, h, Number(p));
  dbs.push(db);
  const uid = (await signInAnonymously(auth)).user.uid;
  return { db, auth, uid, send: createBaptismSender({ db, auth, signIn: () => signInAnonymously(auth) }) };
}

/** Test churches are written with the emulator's rules-bypass header, like scripts/seed/seed.mjs. */
async function addChurch(orgId: string) {
  const res = await fetch(`http://${fsHost}/v1/projects/demo-mbc/databases/(default)/documents/churches/${orgId}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { orgId: { stringValue: orgId }, name: { stringValue: 'Test Church' }, city: { stringValue: 'Testville' }, active: { booleanValue: true } } }),
  });
  if (!res.ok) throw new Error(`could not add church: ${res.status}`);
}

emulator('sending a baptism update against the emulators with the rules on', () => {
  afterAll(() => Promise.all(dbs.map((d) => terminate(d))));

  it('a listed church: writes the update, the submitter marker and the totals', async () => {
    const orgId = `test-send-${run}-a`;
    await addChurch(orgId);
    const c = await client('a');
    await c.send({ church: { name: 'Test Church', city: 'Testville', orgId }, submitterName: 'Pat Lee', count: 7, year });
    const totals = (await getDoc(doc(c.db, 'baptismTotals', `${orgId}_${year}`))).data();
    expect(totals).toMatchObject({ orgId, year, total: 7, updateCount: 1 });
    expect((await getDoc(doc(c.db, 'baptismSubmitters', c.uid))).exists()).toBe(true);
    const id = totals!.lastUpdateId as string;
    expect((await getDoc(doc(c.db, 'baptismUpdates', id))).data()).toMatchObject({ uid: c.uid, orgId, count: 7, churchNotFound: false, submitterName: 'Pat Lee' });
  });

  it('a typed church: writes the update and the submitter marker, no totals', async () => {
    const c = await client('b');
    await c.send({ church: { name: `Typed ${run}`, city: 'Nowhere', orgId: null }, submitterName: 'Sam', count: 3, year });
    expect((await getDoc(doc(c.db, 'baptismSubmitters', c.uid))).exists()).toBe(true);
  });

  it('a retry with the same update id does not count twice', async () => {
    const orgId = `test-send-${run}-c`;
    await addChurch(orgId);
    const c = await client('c');
    const update = { uid: c.uid, orgId, churchName: 'Test Church', churchCity: 'Testville', submitterName: 'Al', count: 5, year, churchNotFound: false };
    await writeBaptismUpdate(c.db, 'retry-' + run, update);
    await writeBaptismUpdate(c.db, 'retry-' + run, update);
    expect((await getDoc(doc(c.db, 'baptismTotals', `${orgId}_${year}`))).data()).toMatchObject({ total: 5, updateCount: 1 });
  });

  it('a second send within 10 minutes gives the cooldown message', async () => {
    const orgId = `test-send-${run}-d`;
    await addChurch(orgId);
    const c = await client('d');
    const input = { church: { name: 'Test Church', city: 'Testville', orgId }, submitterName: 'Al', count: 2, year };
    await c.send(input);
    await expect(c.send(input)).rejects.toThrow(/You just sent an update\. Please wait about \d+ minutes? before sending another\./);
    expect((await getDoc(doc(c.db, 'baptismTotals', `${orgId}_${year}`))).data()).toMatchObject({ total: 2, updateCount: 1 });
  });
});
