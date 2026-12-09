import { useRouter } from 'expo-router';

import { BaptismsForm } from '../baptisms/BaptismsForm';
import { useChurches } from '../data/useChurches';
import { sendBaptismUpdate } from '../data/sendBaptism';
import { fetchTotals } from '../data/totalsSource';
import { Screen } from '../ui';

export default function BaptismsScreen() {
  const router = useRouter();
  const churches = useChurches(true);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen title="MB Baptisms" onBack={back}>
      <BaptismsForm churches={churches} loadTotals={fetchTotals} send={sendBaptismUpdate} onDone={() => router.replace('/')} />
    </Screen>
  );
}
