import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';

import { usePassport } from '../../data/PassportProvider';
import { listedHuntIds } from '../../domain/passport';
import { HuntHub } from '../../passport/HuntHub';
import { Screen, Text } from '../../ui';

// The hunt list. With exactly one hunt it skips itself and opens that hunt, replacing this entry so Back goes home.
export default function PassportHubScreen() {
  const router = useRouter();
  const { state, loaded, flush } = usePassport();
  const ids = listedHuntIds(state);
  const single = loaded && ids.length === 1 ? ids[0] : null;
  useEffect(() => {
    if (loaded) void flush('hub');
  }, [loaded, flush]);
  useEffect(() => {
    if (single) router.replace({ pathname: '/passport/hunt/[huntId]', params: { huntId: single } });
  }, [single, router]);
  return (
    <Screen title="Scavenger Hunts" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      {!loaded || single ? <Text c="textSecondary">Loading…</Text> : <HuntHub state={state} onOpen={(huntId) => router.push({ pathname: '/passport/hunt/[huntId]', params: { huntId } })} />}
    </Screen>
  );
}
