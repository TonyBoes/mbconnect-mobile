import React from 'react';
import { View } from 'react-native';

import type { Freshness } from '../domain/alerts';
import { safeHttpsUrl, type CalendarEvent } from '../domain/calendar';
import { deviceTimeZone, formatEventWhen, spanOf } from '../domain/calendarFormat';
import { altText } from '../domain/altText';
import { NewsBody } from '../news/NewsBody';
import { spacing } from '../theme';
import { Button, Card, Chip, FreshnessNotice, LinkButton, Photo, Text } from '../ui';
import { openSafeUrl } from '../html/openUrl';

/** One event: image, title, category and when, place, summary, details, and its buttons. */
export function CalendarDetail({ event, meetingAvailable, onMeeting }: { event: CalendarEvent; meetingAvailable: boolean; onMeeting: () => void }) {
  const when = formatEventWhen(spanOf(event), { deviceTz: deviceTimeZone() });
  const register = safeHttpsUrl(event.registrationUrl);
  const more = safeHttpsUrl(event.url);
  const image = safeHttpsUrl(event.image);
  return (
    <Card flush>
      {image ? <Photo src={{ uri: image }} label="" alt={altText(event.imageAlt)} /> : null}
      <View style={{ padding: spacing.l, gap: spacing.m }}>
        <Text v="title" accessibilityRole="header">{event.title}</Text>
        {event.category ? <Chip label={event.category} /> : null}
        <Text v="headline" c="textSecondary">{when}</Text>
        {event.location || event.address ? (
          <View style={{ gap: spacing.xs }}>
            {event.location ? <Text v="headline">{event.location}</Text> : null}
            {event.address ? <Text c="textSecondary">{event.address}</Text> : null}
          </View>
        ) : null}
        <Text>{event.summary}</Text>
        {event.details ? <NewsBody source={event.details} /> : null}
        {register ? <LinkButton label="Register" icon="open-outline" onPress={() => void openSafeUrl(register)} /> : null}
        {more ? <LinkButton label="More info" icon="open-outline" onPress={() => void openSafeUrl(more)} /> : null}
        {event.category === 'Annual Meeting' && meetingAvailable ? <Button label="Annual Meeting" onPress={onMeeting} /> : null}
      </View>
    </Card>
  );
}

/** The event is not in the loaded window: ended long ago, removed, never existed, or the first answer has not arrived yet. */
export function CalendarNotFound({ freshness, syncedAt, onBack }: { freshness: Freshness; syncedAt: number | null; onBack: () => void }) {
  return (
    <>
      <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="events" />
      {freshness !== 'checking' ? (
        <Card style={{ gap: spacing.m }}>
          <Text v="headline" accessibilityRole="header">This event is not available</Text>
          <Text>It may have ended or been removed.</Text>
          <Button label="Back to Calendar" onPress={onBack} />
        </Card>
      ) : null}
    </>
  );
}
