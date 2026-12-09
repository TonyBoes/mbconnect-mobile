import { doc, getDocFromServer } from 'firebase/firestore';

import { totalsDocId, type Totals } from '../domain/baptisms';
import { countReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';
import { withTimeout } from './withTimeout';

/** One read of `baptismTotals/{orgId}_{year}` (public read, per the rules). Null when nothing has been shared yet. */
export async function fetchTotals(orgId: string, year: number): Promise<Totals | null> {
  const snap = await withTimeout(getDocFromServer(doc(getDb(), 'baptismTotals', totalsDocId(orgId, year)))).catch((e) => {
    reportFirestoreError('baptismTotals', e);
    throw e;
  });
  if (!snap.exists()) return null;
  countReads('baptismTotals', 1, false);
  const x = snap.data();
  return { total: Number(x.total ?? 0), lastUpdatedAt: typeof x.lastUpdatedAt?.toDate === 'function' ? x.lastUpdatedAt.toDate() : null };
}
