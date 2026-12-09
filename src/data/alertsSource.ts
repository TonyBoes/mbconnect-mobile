import { collection, onSnapshot } from 'firebase/firestore';

import type { Alert } from '../domain/alerts';
import { listenerReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';
import type { AlertsSource } from './alertsController';

/** Listens to the whole `alerts` collection (the year filter is applied on the device, as in mbc-app). */
export const firestoreAlertsSource: AlertsSource = {
  subscribe(onAlerts) {
    const count = listenerReads('alerts');
    return onSnapshot(
      collection(getDb(), 'alerts'),
      { includeMetadataChanges: true },
      (snap) => {
        count(snap);
        onAlerts({ alerts: snap.docs.map((d) => ({ ...(d.data() as Alert), id: d.id })), fromCache: snap.metadata.fromCache });
      },
      (e) => {
        // offline or refused: keep what we have
        reportFirestoreError('alerts', e);
      },
    );
  },
};
