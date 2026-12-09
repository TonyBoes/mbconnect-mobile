import { useAppMode } from '../../data/AppModeProvider';
import { MeetingHome } from '../../home/MeetingHome';
import { YearRoundHome } from '../../home/YearRoundHome';
import { Screen } from '../../ui';

// Year-round Home (ticket 08) or meeting Home (ticket 10), by mode.
export default function HomeScreen() {
  const { ready, mode } = useAppMode();
  return (
    <Screen>
      {!ready ? null : mode === 'meeting' ? (
        <MeetingHome />
      ) : (
        <YearRoundHome />
      )}
    </Screen>
  );
}
