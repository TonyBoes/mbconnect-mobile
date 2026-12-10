import { collection, getDocsFromServer, query, Timestamp, where, type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore';

import { calendarEndBound, compareCalendarEvents, type CalendarEvent } from '../domain/calendar';
import type { CalendarSource } from './calendarController';
import { countReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';

const ms = (v: unknown): number | undefined => (v instanceof Timestamp ? v.toMillis() : undefined);

function toEvent(d: QueryDocumentSnapshot<DocumentData>): CalendarEvent {
  const x = d.data();
  const start = ms(x.start) ?? 0;
  return {
    id: d.id,
    title: String(x.title ?? ''),
    start,
    end: ms(x.end) ?? start,
    allDay: x.allDay === true ? true : undefined,
    location: x.location || undefined,
    address: x.address || undefined,
    summary: String(x.summary ?? ''),
    details: x.details || undefined,
    category: x.category || undefined,
    registrationUrl: x.registrationUrl || undefined,
    url: x.url || undefined,
    image: x.image || undefined,
    imageAlt: x.imageAlt || undefined,
  };
}

/** One read with mbc-app's query, `active == true` and `end >= now - 90 days`, so the existing index serves it. Start ascending. */
export const firestoreCalendarSource: CalendarSource = {
  async fetch() {
    const ref = query(collection(getDb(), 'calendarEvents'), where('active', '==', true), where('end', '>=', Timestamp.fromMillis(calendarEndBound(Date.now()))));
    // From the server, never the device: offline, getDocs answers "no documents", which would wipe the saved copy.
    const snap = await getDocsFromServer(ref).catch((e) => {
      reportFirestoreError('calendar', e);
      throw e;
    });
    countReads('calendar', snap.size, false);
    return snap.docs.map(toEvent).sort(compareCalendarEvents);
  },
};
