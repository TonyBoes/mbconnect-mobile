import { signInAnonymously, type Auth } from 'firebase/auth';
import { collection, doc, getDocs, onSnapshot, query, setDoc, where, type Firestore } from 'firebase/firestore';

import type { Booth, Hunt } from '../domain/passport';
import { listenerReads, reportFirestoreError } from './diagnostics';
import { ensureSignedIn } from './ensureSignedIn';
import { getAppAuth, getDb } from './firebase';
import type { PassportSource } from './passportController';
import { withTimeout } from './withTimeout';

/** The passport's Firestore side, as mbc-app's passport-repository: hunts with `active == true`, all booths, `setDoc` to the deterministic id. */
export function createFirestorePassportSource(deps: { db: Firestore; auth: Auth; signIn: () => Promise<{ user: { uid: string } }> }): PassportSource {
  const { db } = deps;
  return {
    async fetchBooths() {
      const snap = await withTimeout(getDocs(collection(db, 'booths')));
      return snap.docs.map((d) => ({ ...(d.data() as Omit<Booth, 'id'>), id: d.id }));
    },
    watchHunts(onHunts) {
      const count = listenerReads('hunts');
      return onSnapshot(
        query(collection(db, 'hunts'), where('active', '==', true)),
        { includeMetadataChanges: true },
        (snap) => {
          count(snap);
          onHunts({ hunts: snap.docs.map((d) => ({ ...(d.data() as Omit<Hunt, 'id'>), id: d.id })), fromCache: snap.metadata.fromCache });
        },
        (e) => reportFirestoreError('hunts', e), // offline or refused: keep what we have
      );
    },
    watchBooths(onBooths) {
      const count = listenerReads('booths');
      return onSnapshot(
        collection(db, 'booths'),
        { includeMetadataChanges: true },
        (snap) => {
          count(snap);
          onBooths({ booths: snap.docs.map((d) => ({ ...(d.data() as Omit<Booth, 'id'>), id: d.id })), fromCache: snap.metadata.fromCache });
        },
        (e) => reportFirestoreError('booths', e),
      );
    },
    ensureSignedIn: () => ensureSignedIn(deps.auth, deps.signIn),
    write: (item) => withTimeout(setDoc(doc(db, item.collection, item.docId), item.data)),
  };
}

/** The app's passport source, on the app's Firestore and Auth (created on first use). */
let appSource: PassportSource | null = null;
const app = (): PassportSource => {
  if (!appSource) {
    const auth = getAppAuth();
    appSource = createFirestorePassportSource({ db: getDb(), auth, signIn: () => signInAnonymously(auth) });
  }
  return appSource;
};
export const passportSource: PassportSource = {
  fetchBooths: () => app().fetchBooths(),
  watchHunts: (cb) => app().watchHunts(cb),
  watchBooths: (cb) => app().watchBooths(cb),
  ensureSignedIn: () => app().ensureSignedIn(),
  write: (item) => app().write(item),
};
