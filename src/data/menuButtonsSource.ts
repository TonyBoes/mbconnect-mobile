import { collection, getDocs } from 'firebase/firestore';

import type { MenuButton } from '../domain/menuButtons';
import { getDb } from './firebase';
import type { MenuButtonsSource } from './menuButtonsController';

/** One read of `menuButtons` (readable by everyone, per the rules). Missing fields get safe defaults. */
export const firestoreMenuButtonsSource: MenuButtonsSource = {
  async fetch() {
    const snap = await getDocs(collection(getDb(), 'menuButtons'));
    return snap.docs.map((d): MenuButton => {
      const x = d.data();
      return {
        id: d.id,
        label: String(x.label ?? ''),
        active: x.active === true,
        priority: Number(x.priority ?? 0),
        icon: x.icon || undefined,
        image: x.image || undefined,
        link: String(x.link ?? ''),
        linkType: x.linkType === 'pdf' ? 'pdf' : 'web',
      };
    });
  },
};
