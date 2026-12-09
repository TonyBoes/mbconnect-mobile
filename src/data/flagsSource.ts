import { doc, onSnapshot } from 'firebase/firestore';

import { getDb } from './firebase';
import type { Flags } from './flags';
import type { FlagsSource } from './modeController';

/** Listens to `flags/current`. Only server-confirmed answers are passed on; offline, nothing arrives and the cache stands. */
export const firestoreFlagsSource: FlagsSource = {
  subscribe(onFlags) {
    return onSnapshot(
      doc(getDb(), 'flags', 'current'),
      (snap) => {
        if (snap.exists() && !snap.metadata.fromCache) onFlags(snap.data() as Flags);
      },
      () => {
        // offline or refused: keep what we have
      },
    );
  },
};
