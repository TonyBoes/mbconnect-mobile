import { signInAnonymously, type Auth } from 'firebase/auth';
import { collection, doc, runTransaction, serverTimestamp, type DocumentData, type Firestore } from 'firebase/firestore';

import type { BaptismInput, BaptismSend } from '../baptisms/BaptismsForm';
import { assertCooldownElapsed, friendlySubmitError, TimeoutError, type BaptismUpdate } from '../domain/baptismSend';
import { totalsDocId } from '../domain/baptisms';
import { ensureSignedIn } from './ensureSignedIn';
import { getAppAuth, getDb } from './firebase';

const NETWORK_TIMEOUT_MS = 15000;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError()), ms);
  });
  p.catch(() => {}); // a late failure after the timeout is not an unhandled rejection
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

const lastAtOf = (snap: { exists(): boolean; data(): DocumentData | undefined }): number | null =>
  snap.exists() ? (snap.data()?.lastAt?.toMillis?.() ?? null) : null;

/**
 * One transaction, in mbc-app's order: an existing update id means an earlier attempt landed (done); read the
 * cooldown marker; for a listed church read the totals; then write update, submitter marker and totals. A
 * transaction never queues offline. The fields are exactly what firestore.rules require, with the server time.
 */
export function writeBaptismUpdate(db: Firestore, updateId: string, update: BaptismUpdate): Promise<void> {
  const updateRef = doc(db, 'baptismUpdates', updateId);
  const submitterRef = doc(db, 'baptismSubmitters', update.uid);
  const totalsRef = update.orgId ? doc(db, 'baptismTotals', totalsDocId(update.orgId, update.year)) : null;
  return withTimeout(
    runTransaction(db, async (tx) => {
      if ((await tx.get(updateRef)).exists()) return;
      assertCooldownElapsed(lastAtOf(await tx.get(submitterRef)));
      const prev = totalsRef ? (await tx.get(totalsRef)).data() : undefined;
      tx.set(updateRef, { ...update, createdAt: serverTimestamp() });
      tx.set(submitterRef, { lastAt: serverTimestamp() });
      if (totalsRef && update.orgId) {
        tx.set(totalsRef, {
          orgId: update.orgId,
          year: update.year,
          total: Number(prev?.total ?? 0) + update.count,
          updateCount: Number(prev?.updateCount ?? 0) + 1,
          lastUpdatedAt: serverTimestamp(),
          lastUpdateId: updateId,
        });
      }
    }),
    NETWORK_TIMEOUT_MS,
  );
}

/**
 * Signs in invisibly, then writes. The update id is kept after a failed attempt, so a retry of the same update
 * cannot count twice if the first one actually landed; it is dropped once the send succeeds.
 */
export function createBaptismSender(deps: { db: Firestore; auth: Auth; signIn: () => Promise<{ user: { uid: string } }> }): BaptismSend {
  let pending: { key: string; id: string } | null = null;
  return async (input: BaptismInput) => {
    try {
      const uid = await ensureSignedIn(deps.auth, deps.signIn);
      const key = JSON.stringify(input);
      if (pending?.key !== key) pending = { key, id: doc(collection(deps.db, 'baptismUpdates')).id };
      await writeBaptismUpdate(deps.db, pending.id, {
        uid,
        orgId: input.church.orgId,
        churchName: input.church.name,
        churchCity: input.church.city,
        submitterName: input.submitterName,
        count: input.count,
        year: input.year,
        churchNotFound: !input.church.orgId,
      });
      pending = null;
    } catch (err) {
      throw new Error(friendlySubmitError(err));
    }
  };
}

export const sendBaptismUpdate: BaptismSend = (input) =>
  createBaptismSender({ db: getDb(), auth: getAppAuth(), signIn: () => signInAnonymously(getAppAuth()) })(input);
