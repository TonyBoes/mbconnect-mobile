import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect } from 'react';

import { getDb } from '../../../../data/firebase';
import { readRedemption } from '../../../../data/redemption';
import { usePassport } from '../../../../data/PassportProvider';
import { CompletionPage } from '../../../../passport/CompletionPage';
import { Screen } from '../../../../ui';

export default function PassportCompleteScreen() {
  const { huntId } = useLocalSearchParams<{ huntId: string }>();
  const router = useRouter();
  const { state, loaded, flush } = usePassport();
  const toHunt = useCallback(() => router.replace({ pathname: '/passport/hunt/[huntId]', params: { huntId } }), [router, huntId]);
  useEffect(() => {
    if (loaded) void flush('complete');
  }, [loaded, flush]);
  return (
    <Screen title="Hunt Complete" onBack={() => (router.canGoBack() ? router.back() : toHunt())}>
      <CompletionPage huntId={huntId} state={state} loaded={loaded} onRedirect={toHunt} onBackToHunt={toHunt} readRedemption={(runId) => readRedemption(getDb(), runId)} />
    </Screen>
  );
}
