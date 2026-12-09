import { signInAnonymously, type Auth } from 'firebase/auth';
import { collection, doc, runTransaction, serverTimestamp, type DocumentData, type Firestore } from 'firebase/firestore';

import type { BaptismInput, BaptismSend } from '../baptisms/BaptismsForm';
import { assertCooldownElapsed, friendlySubmitError, type BaptismUpdate } from '../domain/baptismSend';
import { totalsDocId } from '../domain/baptisms';
import { ensureSignedIn } from './ensureSignedIn';
import { getAppAuth, getDb } from './firebase';
import { withTimeout } from './withTimeout';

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
  );
}

/**
 * Signs in invisibly, then writes. Like mbc-app: one pending update id per sender (one sender per visit to the
 * screen), minted on the first attempt and reused on every retry whatever the user edits, so a retry cannot
 * count twice if an earlier attempt landed. It is dropped once a send succeeds; leaving the screen drops the sender.
 */
export function createBaptismSender(deps: { db: Firestore; auth: Auth; signIn: () => Promise<{ user: { uid: string } }> }): BaptismSend {
  let pendingId: string | null = null;
  return async (input: BaptismInput) => {
    try {
      const signedInUid = await ensureSignedIn(deps.auth, deps.signIn);
      pendingId ??= doc(collection(deps.db, 'baptismUpdates')).id;
      await writeBaptismUpdate(deps.db, pendingId, {
        uid: deps.auth.currentUser?.uid ?? signedInUid, // the user as of now, right before the write
        orgId: input.church.orgId,
        churchName: input.church.name,
        churchCity: input.church.city,
        submitterName: input.submitterName,
        count: input.count,
        year: input.year,
        churchNotFound: !input.church.orgId,
      });
      pendingId = null;
    } catch (err) {
      throw new Error(friendlySubmitError(err));
    }
  };
}

/** A sender for one visit to the Baptisms screen: it holds that visit's pending update id. */
export const createVisitSender = (): BaptismSend =>
  createBaptismSender({ db: getDb(), auth: getAppAuth(), signIn: () => signInAnonymously(getAppAuth()) });
