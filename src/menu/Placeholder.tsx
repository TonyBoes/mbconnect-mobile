import { useRouter } from 'expo-router';

import { Card, Screen, Text } from '../ui';

// Stand-in for a screen a later ticket builds: a header with a back button and one line of copy.
export default function Placeholder({ title }: { title: string }) {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen title={title} onBack={back}>
      <Card>
        <Text>{title} is coming soon.</Text>
      </Card>
    </Screen>
  );
}
