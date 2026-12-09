import { useRouter } from 'expo-router';

import { SpeakersView } from '../meeting/SpeakersView';
import { Screen } from '../ui';

export default function SpeakersScreen() {
  const router = useRouter();
  return (
    <Screen title="Speaker Bios" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <SpeakersView />
    </Screen>
  );
}
