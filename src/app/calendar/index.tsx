import { useRouter } from 'expo-router';
import React from 'react';

import { useCalendar } from '../../data/CalendarProvider';
import { CalendarFeed, CalendarTabBar, type Segment } from '../../calendar/CalendarList';
import { Screen } from '../../ui';

export default function CalendarScreen() {
  const router = useRouter();
  const { events, freshness, syncedAt } = useCalendar();
  const [segment, setSegment] = React.useState<Segment>(0);
  const [category, setCategory] = React.useState<string | null>(null);
  // Ticks so an event moves to Past while the screen stays open.
  const [nowMs, setNowMs] = React.useState(Date.now);
  React.useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen title="Calendar" onBack={back} headerExtra={<CalendarTabBar active={segment} onChange={setSegment} />}>
      <CalendarFeed events={events} segment={segment} category={category} onCategory={setCategory} freshness={freshness} syncedAt={syncedAt} nowMs={nowMs} onOpen={(id) => router.push(`/calendar/${encodeURIComponent(id)}`)} />
    </Screen>
  );
}
