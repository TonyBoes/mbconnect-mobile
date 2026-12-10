import { doc, getDoc, type Firestore } from 'firebase/firestore';

import { reportFirestoreError } from './diagnostics';
import { withTimeout } from './withTimeout';

/**
 * One read of the attendee's own prize record. Null when there is none: the rule refuses a `get` of a missing
 * document (permission-denied), which is read as "not collected yet". Other failures (offline, timeout) reject.
 */
export async function readRedemption(db: Firestore, runId: string): Promise<{ tier: string | null } | null> {
  try {
    const snap = await withTimeout(getDoc(doc(db, 'redemptions', runId)));
    if (!snap.exists()) return null;
    const tier = snap.data().tier;
    return { tier: typeof tier === 'string' && tier ? tier : null };
  } catch (e) {
    const code = (e as { code?: string }).code;
    reportFirestoreError('redemption', { code }, 'read'); // the code only: the message names the document
    if (code === 'permission-denied') return null;
    throw e;
  }
}
