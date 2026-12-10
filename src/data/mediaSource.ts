import { collection, getDocsFromServer } from 'firebase/firestore';

import type { Media } from '../domain/media';
import { countReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';
import type { MediaSource } from './mediaController';

const text = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined);

/** One read, from the server, of `media` (readable by everyone, per the rules). The app drops held items and orders them. */
export const firestoreMediaSource: MediaSource = {
  async fetch() {
    // From the server, never the device: offline, getDocs answers "no documents", which would wipe the saved copy.
    const snap = await getDocsFromServer(collection(getDb(), 'media')).catch((e) => {
      reportFirestoreError('media', e);
      throw e;
    });
    countReads('media', snap.size, false);
    return snap.docs.map((d): Media => {
      const x = d.data();
      return {
        id: d.id,
        year: Number(x.year ?? 0),
        title: String(x.title ?? ''),
        speakerName: String(x.speakerName ?? ''),
        priority: Number(x.priority ?? 0),
        event: String(x.event ?? ''),
        hold: x.hold === true,
        videoLink: text(x.videoLink),
        audioLink: text(x.audioLink),
        thumb: text(x.thumb),
        thumbAlt: text(x.thumbAlt),
        notes: text(x.notes),
      };
    });
  },
};
