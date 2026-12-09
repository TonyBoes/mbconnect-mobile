import { collection, getDocsFromServer } from 'firebase/firestore';

import type { Church } from '../domain/churches';
import type { ChurchesSource } from './churchesController';
import { countReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';
import { withTimeout } from './withTimeout';

/** One read, from the server, of `churches` (readable by everyone, per the rules). */
export const firestoreChurchesSource: ChurchesSource = {
  async fetch() {
    const snap = await withTimeout(getDocsFromServer(collection(getDb(), 'churches'))).catch((e) => {
      reportFirestoreError('churches', e);
      throw e;
    });
    countReads('churches', snap.size, false);
    return snap.docs.map((d): Church => {
      const x = d.data();
      return { orgId: String(x.orgId ?? d.id), name: String(x.name ?? ''), city: String(x.city ?? ''), active: x.active !== false };
    });
  },
};
