import { useRouter } from 'expo-router';

import { MeetingHome } from '../home/MeetingHome';
import { Screen } from '../ui';

// Annual Meeting from the menu: the meeting Home under a header with a back button.
export default function MeetingScreen() {
  const router = useRouter();
  return (
    <Screen title="Annual Meeting" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <MeetingHome />
    </Screen>
  );
}
