import { useRouter } from 'expo-router';
import React from 'react';

import { EventsView, eventSegments } from '../meeting/EventsView';
import { Screen, Tabs } from '../ui';

export default function EventsScreen() {
  const router = useRouter();
  const [index, setIndex] = React.useState(0);
  // The 30-minute rule is recomputed each minute, so an event moves to Past while the screen stays open.
  const [nowMs, setNowMs] = React.useState(Date.now);
  React.useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const segments = eventSegments(nowMs);
  const active = Math.min(index, segments.length - 1);
  return (
    <Screen title="Related Events" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} headerExtra={<Tabs items={segments.map((s) => s.label)} active={active} onChange={setIndex} />}>
      <EventsView segment={segments[active].id} nowMs={nowMs} />
    </Screen>
  );
}
