import { useFocusEffect } from 'expo-router';
import React from 'react';

import { AlertsList } from '../../alerts/AlertsList';
import { useAlerts } from '../../data/AlertsProvider';
import { Screen } from '../../ui';

export default function AlertsScreen() {
  const { listed, freshness, syncedAt, markAllRead } = useAlerts();
  // Opening the tab reads every listed alert, and so does one that arrives while it is open.
  useFocusEffect(React.useCallback(() => markAllRead(), [markAllRead]));
  return (
    <Screen title="Alerts" large>
      <AlertsList alerts={listed} freshness={freshness} syncedAt={syncedAt} />
    </Screen>
  );
}
