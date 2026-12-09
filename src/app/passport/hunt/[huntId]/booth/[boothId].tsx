import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import { usePassport } from '../../../../../data/PassportProvider';
import { BoothPage, boothTitle } from '../../../../../passport/BoothPage';
import { Screen } from '../../../../../ui';

export default function PassportBoothScreen() {
  const { huntId, boothId } = useLocalSearchParams<{ huntId: string; boothId: string }>();
  const router = useRouter();
  const { state, loaded } = usePassport();
  const toHunt = useCallback(() => router.replace({ pathname: '/passport/hunt/[huntId]', params: { huntId } }), [router, huntId]);
  return (
    <Screen title={boothTitle(state, huntId, boothId)} onBack={() => (router.canGoBack() ? router.back() : toHunt())}>
      <BoothPage
        huntId={huntId}
        boothId={boothId}
        state={state}
        loaded={loaded}
        onScan={() => router.push({ pathname: '/passport/hunt/[huntId]/scan', params: { huntId } })}
        onBackToHunt={toHunt}
        onNotFound={toHunt}
      />
    </Screen>
  );
}
