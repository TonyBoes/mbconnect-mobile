import { collection, getDocs, query, Timestamp, where, type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore';

import { calendarEndBound, compareCalendarEvents, type CalendarEvent } from '../domain/calendar';
import type { CalendarSource } from './calendarController';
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
  };
}

/** One read with mbc-app's query, `active == true` and `end >= now - 90 days`, so the existing index serves it. Start ascending. */
export const firestoreCalendarSource: CalendarSource = {
  async fetch() {
    const ref = query(collection(getDb(), 'calendarEvents'), where('active', '==', true), where('end', '>=', Timestamp.fromMillis(calendarEndBound(Date.now()))));
    const snap = await getDocs(ref);
    return snap.docs.map(toEvent).sort(compareCalendarEvents);
  },
};
