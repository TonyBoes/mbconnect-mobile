import { useRouter } from 'expo-router';
import React from 'react';

import { SCHEDULE_SEGMENTS, ScheduleView } from '../meeting/ScheduleView';
import { Screen, Tabs } from '../ui';

export default function ScheduleScreen() {
  const router = useRouter();
  const [segment, setSegment] = React.useState(1);
  return (
    <Screen title="Schedule" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} headerExtra={<Tabs items={SCHEDULE_SEGMENTS} active={segment} onChange={setSegment} />}>
      <ScheduleView segment={segment} />
    </Screen>
  );
}
