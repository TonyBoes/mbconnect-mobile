import { useRouter } from 'expo-router';
import React from 'react';

import { useAlerts } from '../data/AlertsProvider';
import { Banner } from '../ui';

export const unreadLabel = (n: number) => `You have ${n} unread alert${n === 1 ? '' : 's'}`;

/** The Home banner: not dismissible, gone only once Alerts has been opened. For both Homes. */
export function UnreadAlertsBanner() {
  const { unread } = useAlerts();
  const router = useRouter();
  if (unread === 0) return null;
  return <Banner tone="warning" icon="notifications" text={unreadLabel(unread)} chevron onPress={() => router.push('/alerts')} />;
}
