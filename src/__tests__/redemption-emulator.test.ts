import { afterAll, describe, expect, it } from '@jest/globals';
import '../test-support/nodeFetch'; // first: firebase/auth captures the global fetch when it loads
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, terminate, type Firestore } from 'firebase/firestore';

import { readRedemption } from '../data/redemption';

// Reads a redemption with the security rules on. Skipped unless both are set:
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:8350 pnpm jest src/__tests__/redemption-emulator
// Seeds with the rules-bypass header under unique ids and deletes them afterwards; nothing is cleared.
const fsHost = process.env.FIRESTORE_EMULATOR_HOST;
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const emulator = fsHost && authHost ? describe : describe.skip;

const run = Math.random().toString(36).slice(2, 8);
const dbs: Firestore[] = [];
const seeded: string[] = [];
const url = (id: string) => `http://${fsHost}/v1/projects/demo-mbc/databases/(default)/documents/redemptions/${id}`;

async function client(name: string) {
  const app = initializeApp({ projectId: 'demo-mbc', apiKey: 'demo-key' }, `redeem-${run}-${name}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${authHost}`, { disableWarnings: true });
  const db = getFirestore(app);
  const [h, p] = fsHost!.split(':');
  connectFirestoreEmulator(db, h, Number(p));
  dbs.push(db);
  const uid = (await signInAnonymously(auth)).user.uid;
  return { db, uid };
}

async function seed(id: string, uid: string, tier?: string) {
  const fields: Record<string, unknown> = { id: { stringValue: id }, uid: { stringValue: uid }, huntId: { stringValue: `test-${run}` } };
  if (tier) fields.tier = { stringValue: tier };
  const res = await fetch(url(id), { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
  if (!res.ok) throw new Error(`could not seed: ${res.status}`);
  seeded.push(id);
}

emulator('reading the own prize record against the emulators with the rules on', () => {
  afterAll(async () => {
    await Promise.all(seeded.map((id) => fetch(url(id), { method: 'DELETE', headers: { Authorization: 'Bearer owner' } })));
    await Promise.all(dbs.map((d) => terminate(d)));
  });

  it('the attendee reads their own redemption, with the tier given', async () => {
    const c = await client('a');
    const id = `test-${run}_${c.uid}`;
    await seed(id, c.uid, 'Silver');
    expect(await readRedemption(c.db, id)).toEqual({ tier: 'Silver' });
  });

  it('a redemption without a tier reads as collected with no tier', async () => {
    const c = await client('b');
    const id = `test-${run}_${c.uid}`;
    await seed(id, c.uid);
    expect(await readRedemption(c.db, id)).toEqual({ tier: null });
  });

  it('a missing redemption is refused by the rules and read as none', async () => {
    const c = await client('c');
    expect(await readRedemption(c.db, `test-${run}_${c.uid}`)).toBeNull();
  });

  it("someone else's redemption is refused and read as none", async () => {
    const owner = await client('d');
    const other = await client('e');
    const id = `test-${run}_${owner.uid}`;
    await seed(id, owner.uid, 'Gold');
    expect(await readRedemption(other.db, id)).toBeNull();
  });
});
