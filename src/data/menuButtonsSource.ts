import { collection, getDocsFromServer } from 'firebase/firestore';

import type { MenuButton } from '../domain/menuButtons';
import { countReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';
import type { MenuButtonsSource } from './menuButtonsController';

/** One read, from the server, of `menuButtons` (readable by everyone, per the rules). Missing fields get safe defaults. */
export const firestoreMenuButtonsSource: MenuButtonsSource = {
  async fetch() {
    // From the server, never the device: offline, getDocs answers "no documents", which would wipe the saved copy.
    const snap = await getDocsFromServer(collection(getDb(), 'menuButtons')).catch((e) => {
      reportFirestoreError('menuButtons', e);
      throw e;
    });
    countReads('menuButtons', snap.size, false);
    return snap.docs.map((d): MenuButton => {
      const x = d.data();
      return {
        id: d.id,
        label: String(x.label ?? ''),
        active: x.active === true,
        priority: Number(x.priority ?? 0),
        icon: x.icon || undefined,
        image: x.image || undefined,
        imageAlt: x.imageAlt || undefined,
        link: String(x.link ?? ''),
        linkType: x.linkType === 'pdf' ? 'pdf' : 'web',
      };
    });
  },
};
