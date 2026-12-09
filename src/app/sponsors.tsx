import { useRouter } from 'expo-router';

import { SponsorsView } from '../meeting/SponsorsView';
import { Screen } from '../ui';

export default function SponsorsScreen() {
  const router = useRouter();
  return (
    <Screen title="Sponsors" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <SponsorsView />
    </Screen>
  );
}
