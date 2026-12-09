import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';

import { CalendarDetail, CalendarNotFound } from '../../calendar/CalendarDetail';
import { useAppMode } from '../../data/AppModeProvider';
import { useCalendar } from '../../data/CalendarProvider';
import { Screen } from '../../ui';

export default function CalendarDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { events, freshness, syncedAt } = useCalendar();
  const { meetingMenuAvailable } = useAppMode();
  const event = events.find((e) => e.id === id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/calendar'));
  return (
    <Screen title="Calendar" onBack={back}>
      {event ? (
        <CalendarDetail event={event} meetingAvailable={meetingMenuAvailable} onMeeting={() => router.push('/meeting')} />
      ) : (
        <CalendarNotFound freshness={freshness} syncedAt={syncedAt} onBack={() => router.replace('/calendar')} />
      )}
    </Screen>
  );
}
