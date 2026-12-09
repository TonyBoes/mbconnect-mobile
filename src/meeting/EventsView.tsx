import React from 'react';
import { View } from 'react-native';

import { events } from '../data/events';
import { splitEvents, type EventItem } from '../domain/events';
import { HtmlContent } from '../html/HtmlContent';
import { spacing } from '../theme';
import { Card, Chip, LinkButton, Photo, Text } from '../ui';
import { openSafeUrl } from '../html/openUrl';

export type EventsSegment = 'open' | 'committee' | 'past';

/** The tabs present for the current time: Committees and Past only when they have events. */
export function eventSegments(nowMs: number): { id: EventsSegment; label: string; list: EventItem[] }[] {
  const { upcoming, past } = splitEvents(events, nowMs);
  const out: { id: EventsSegment; label: string; list: EventItem[] }[] = [{ id: 'open', label: 'Attendees', list: upcoming.filter((e) => e.type === 'open') }];
  const committees = upcoming.filter((e) => e.type === 'committee');
  if (committees.length) out.push({ id: 'committee', label: 'Committees', list: committees });
  if (past.length) out.push({ id: 'past', label: 'Past', list: past });
  return out;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <Text v="subhead">
      <Text v="subhead" style={{ fontWeight: '700' }}>{label}: </Text>
      {value}
    </Text>
  );
}

function EventCard({ e }: { e: EventItem }) {
  return (
    <Card flush>
      {e.image ? <Photo src={e.image} label={e.title} /> : null}
      <View style={{ padding: spacing.l, gap: spacing.s }}>
        <Text v="headline" accessibilityRole="header">{e.title}</Text>
        <Text v="footnote" c="textSecondary">{`${e.day}, ${e.date}, ${e.time}`}</Text>
        {e.invitation || e.registration ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s, rowGap: spacing.xs }}>
            {e.invitation ? <Chip label="By Invitation Only" tone="danger" icon="lock-closed" /> : null}
            {e.registration ? <Chip label="Registration Required" tone="warning" icon="create" /> : null}
          </View>
        ) : null}
        {e.location ? (
          <View style={{ gap: spacing.xs }}>
            <Detail label="Location" value={e.location} />
            {e.address ? <Text v="subhead">{e.address}</Text> : null}
            {e.level ? <Detail label="Level" value={e.level} /> : null}
            {e.room ? <Detail label="Room" value={e.room} /> : null}
          </View>
        ) : null}
        {e.details ? <HtmlContent html={e.details} /> : null}
        {e.url ? <LinkButton label={e.registration ? 'Register / More Info' : 'More Information'} icon="open-outline" onPress={() => void openSafeUrl(e.url)} /> : null}
      </View>
    </Card>
  );
}

export function EventsView({ segment, nowMs }: { segment: EventsSegment; nowMs: number }) {
  const segments = eventSegments(nowMs);
  const current = segments.find((s) => s.id === segment) ?? segments[0];
  return (
    <>
      {current.id === 'committee' ? (
        <Card>
          <Text>These are working meetings of convention committees, not open sessions. Attendees are not expected to join unless they serve on the committee.</Text>
        </Card>
      ) : null}
      {current.list.map((e, i) => (
        <EventCard key={`${e.datetime}-${e.title}-${i}`} e={e} />
      ))}
      {current.list.length === 0 ? (
        <Card>
          <Text v="headline">No events right now</Text>
          <Text c="textSecondary">Related events appear here as they are announced.</Text>
        </Card>
      ) : null}
    </>
  );
}
