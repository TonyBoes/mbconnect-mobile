import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';

import { Screen, Text } from '../../../../ui';

// Placeholder until ticket 05 builds the scan screen.
export default function PassportScanScreen() {
  const { huntId } = useLocalSearchParams<{ huntId: string }>();
  const router = useRouter();
  return (
    <Screen title="Scan" onBack={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/passport/hunt/[huntId]', params: { huntId } }))}>
      <Text c="textSecondary">Scanning is coming soon.</Text>
    </Screen>
  );
}
