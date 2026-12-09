import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';

import { Screen, Text } from '../../../../ui';

// Placeholder until ticket 06 builds the completion screen.
export default function PassportCompleteScreen() {
  const { huntId } = useLocalSearchParams<{ huntId: string }>();
  const router = useRouter();
  return (
    <Screen title="Completion" onBack={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/passport/hunt/[huntId]', params: { huntId } }))}>
      <Text c="textSecondary">The completion code is coming soon.</Text>
    </Screen>
  );
}
