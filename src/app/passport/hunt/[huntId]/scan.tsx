import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { Platform } from 'react-native';

import { usePassport } from '../../../../data/PassportProvider';
import { scan, type ScanResult } from '../../../../domain/passport';
import { ScanPage } from '../../../../passport/ScanPage';
import { Screen } from '../../../../ui';

export default function PassportScanScreen() {
  const { huntId } = useLocalSearchParams<{ huntId: string }>();
  const router = useRouter();
  const { change } = usePassport();
  const toHunt = useCallback(() => router.replace({ pathname: '/passport/hunt/[huntId]', params: { huntId } }), [router, huntId]);
  const backToHunt = useCallback(() => (router.canGoBack() ? router.back() : toHunt()), [router, toHunt]);
  const onSubmit = useCallback(async (text: string): Promise<ScanResult> => {
    let result: ScanResult | null = null;
    await change((s) => {
      const r = scan(s, huntId, text, new Date());
      result = r.result;
      return r.state;
    });
    return result!;
  }, [change, huntId]);
  return (
    <Screen title="Scan a Booth" onBack={backToHunt}>
      <ScanPage
        huntId={huntId}
        camera={Platform.OS !== 'web'}
        onSubmit={onSubmit}
        onBackToHunt={backToHunt}
        onBackToHunts={() => router.replace('/passport')}
        onComplete={() => router.replace({ pathname: '/passport/hunt/[huntId]/complete', params: { huntId } })}
        onOpenHunt={(id) => router.replace({ pathname: '/passport/hunt/[huntId]', params: { huntId: id } })}
      />
    </Screen>
  );
}
