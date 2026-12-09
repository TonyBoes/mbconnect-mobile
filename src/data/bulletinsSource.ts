import { collection, getDocsFromServer } from 'firebase/firestore';

import type { Bulletin } from '../domain/bulletins';
import type { BulletinsSource } from './bulletinsController';
import { countReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';

/** One read, from the server, of `bulletins` (readable by everyone, per the rules). The app filters by year. */
export const firestoreBulletinsSource: BulletinsSource = {
  async fetch() {
    // From the server, never the device: offline, getDocs answers "no documents", which would wipe the saved copy.
    const snap = await getDocsFromServer(collection(getDb(), 'bulletins')).catch((e) => {
      reportFirestoreError('bulletins', e);
      throw e;
    });
    countReads('bulletins', snap.size, false);
    return snap.docs.map((d): Bulletin => {
      const x = d.data();
      return {
        id: d.id,
        title: String(x.title ?? ''),
        link: String(x.link ?? ''),
        revision: x.revision ? String(x.revision) : undefined,
        year: typeof x.year === 'number' ? x.year : x.year ? Number(x.year) : undefined,
        priority: Number(x.priority ?? 0),
      };
    });
  },
};
