import { doc, onSnapshot } from 'firebase/firestore';

import { countReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';
import type { Flags } from './flags';
import type { FlagsSource } from './modeController';

/** Listens to `flags/current`. Only server-confirmed answers are passed on; offline, nothing arrives and the cache stands. */
export const firestoreFlagsSource: FlagsSource = {
  subscribe(onFlags) {
    return onSnapshot(
      doc(getDb(), 'flags', 'current'),
      // On resume the device already holds the doc, so the server's confirmation changes only the metadata: without this it never arrives.
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.exists() && !snap.metadata.fromCache) {
          countReads('flags', 1, false);
          onFlags(snap.data() as Flags);
        }
      },
      (e) => {
        // offline or refused: keep what we have
        reportFirestoreError('flags', e);
      },
    );
  },
};
