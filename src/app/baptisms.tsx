import { useRouter } from 'expo-router';
import { useState } from 'react';

import { BaptismsForm } from '../baptisms/BaptismsForm';
import { useChurches } from '../data/useChurches';
import { createVisitSender } from '../data/sendBaptism';
import { fetchTotals } from '../data/totalsSource';
import { Screen } from '../ui';

export default function BaptismsScreen() {
  const router = useRouter();
  const [send] = useState(createVisitSender); // one pending update id per visit to this screen
  const churches = useChurches(true);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen title="MB Baptisms" onBack={back}>
      <BaptismsForm churches={churches} loadTotals={fetchTotals} send={send} onDone={() => router.replace('/')} />
    </Screen>
  );
}
