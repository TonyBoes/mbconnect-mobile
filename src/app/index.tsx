import { Card, Screen, Text } from '../ui';
import { useAppMode } from '../data/AppModeProvider';

// Placeholder: the real Home screens (year-round and meeting) come in later tickets.
export default function HomeScreen() {
  const { ready, mode } = useAppMode();
  return (
    <Screen>
      {ready ? (
        <Card>
          <Text v="headline">{mode === 'meeting' ? 'Meeting mode' : 'Year-round mode'}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
