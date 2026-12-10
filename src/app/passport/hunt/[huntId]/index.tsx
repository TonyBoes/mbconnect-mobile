import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';

import { usePassport } from '../../../../data/PassportProvider';
import { useChurches } from '../../../../data/useChurches';
import { claimTier, listedHuntIds, updateAttendee } from '../../../../domain/passport';
import { HuntPage, huntTitle } from '../../../../passport/HuntPage';
import { Screen } from '../../../../ui';

export default function PassportHuntScreen() {
  const { huntId } = useLocalSearchParams<{ huntId: string }>();
  const router = useRouter();
  const { state, loaded, startHunt, flush, change } = usePassport();
  const hasRun = !!state.hunts[huntId];
  const churches = useChurches(loaded && !hasRun);
  useEffect(() => {
    if (loaded) void flush('hunt');
  }, [loaded, flush]);
  // The hub skips itself for a single hunt, so Back from that hunt goes home, not to a list that would bounce.
  const toHunts = () => router.replace(listedHuntIds(state).length === 1 ? '/' : '/passport');
  const back = () => (listedHuntIds(state).length === 1 ? router.replace('/') : router.canGoBack() ? router.back() : router.replace('/passport'));
  return (
    <Screen title={huntTitle(state, huntId)} onBack={back}>
      <HuntPage huntId={huntId} state={state} loaded={loaded} startHunt={startHunt} churches={churches} onBackToHunts={toHunts}
        onOpenBooth={(boothId) => router.push({ pathname: '/passport/hunt/[huntId]/booth/[boothId]', params: { huntId, boothId } })}
        onScan={() => router.push({ pathname: '/passport/hunt/[huntId]/scan', params: { huntId } })}
        onShowCode={() => router.push({ pathname: '/passport/hunt/[huntId]/complete', params: { huntId } })}
        onClaim={async () => {
          await change((s) => claimTier(s, huntId, new Date()));
          router.push({ pathname: '/passport/hunt/[huntId]/complete', params: { huntId } });
        }}
        saveAttendee={(attendee) => change((s) => updateAttendee(s, attendee))}
      />
    </Screen>
  );
}
