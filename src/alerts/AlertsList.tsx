import React from 'react';

import { Card, FreshnessNotice, Text } from '../ui';
import type { Alert, Freshness } from '../domain/alerts';
import { AlertCard } from './AlertCard';

/** The Alerts screen body: freshness notice, the alerts, and the empty line only when the server has said there are none. */
export function AlertsList({ alerts, freshness, syncedAt }: { alerts: Alert[]; freshness: Freshness; syncedAt: number | null }) {
  const empty = alerts.length === 0;
  return (
    <>
      <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="alerts" empty={empty} />
      {alerts.map((a, n) => (
        <AlertCard key={a.id ?? `${n}-${a.title}`} alert={a} />
      ))}
      {empty && freshness === 'fresh' ? (
        <Card>
          <Text v="headline">No alerts have been posted yet.</Text>
        </Card>
      ) : null}
    </>
  );
}
