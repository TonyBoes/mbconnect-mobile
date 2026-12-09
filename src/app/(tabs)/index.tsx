import { UnreadAlertsBanner } from '../../alerts/UnreadAlertsBanner';
import { useAppMode } from '../../data/AppModeProvider';
import { YearRoundHome } from '../../home/YearRoundHome';
import { Card, Screen, Text } from '../../ui';

// Year-round Home is built (ticket 08). The meeting Home is still a placeholder until ticket 10.
export default function HomeScreen() {
  const { ready, mode } = useAppMode();
  return (
    <Screen>
      {!ready ? null : mode === 'meeting' ? (
        <>
          <UnreadAlertsBanner />
          <Card>
            <Text v="headline">Meeting mode</Text>
          </Card>
        </>
      ) : (
        <YearRoundHome />
      )}
    </Screen>
  );
}
