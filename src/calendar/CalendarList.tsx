import React from 'react';
import { View } from 'react-native';

import type { Freshness } from '../domain/alerts';
import { splitCalendarEvents, type CalendarEvent } from '../domain/calendar';
import { deviceTimeZone, eventDateBlock, formatEventWhen, groupByMonth, spanOf } from '../domain/calendarFormat';
import { radii, spacing, useTheme } from '../theme';
import { Card, Chip, FreshnessNotice, ListRow, Tabs, Text } from '../ui';

export const CALENDAR_SEGMENTS = ['Upcoming', 'Past'] as const;
export type Segment = 0 | 1;

/** The events in a segment. Past is shown most recent first; the source order is start ascending. */
export function eventsInSegment(events: CalendarEvent[], segment: Segment, nowMs: number): CalendarEvent[] {
  const { upcoming, past } = splitCalendarEvents(events, nowMs);
  return segment === 0 ? upcoming : [...past].reverse();
}

/** Category filters only make sense with a choice to make (two or more in this segment). */
export function categoriesIn(events: CalendarEvent[]): string[] {
  const present = [...new Set(events.map((e) => e.category).filter((c): c is string => !!c))].sort();
  return present.length > 1 ? present : [];
}

export function CalendarTabBar({ active, onChange }: { active: Segment; onChange: (i: Segment) => void }) {
  return <Tabs items={[...CALENDAR_SEGMENTS]} active={active} onChange={(i) => onChange(i as Segment)} />;
}

function DateBlock({ start }: { start: number }) {
  const { colors } = useTheme();
  const { month, day } = eventDateBlock(start);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ minWidth: spacing.xxl + spacing.l, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radii.s, backgroundColor: colors.background }}>
      <Text v="caption" c="textSecondary" style={{ fontWeight: '700' }}>{month}</Text>
      <Text v="title">{day}</Text>
    </View>
  );
}

export function CalendarFeed({
  events,
  segment,
  category,
  onCategory,
  freshness,
  syncedAt,
  nowMs,
  onOpen,
}: {
  events: CalendarEvent[];
  segment: Segment;
  /** The chosen category filter, or null for All. */
  category: string | null;
  onCategory: (c: string | null) => void;
  freshness: Freshness;
  syncedAt: number | null;
  nowMs: number;
  onOpen: (id: string) => void;
}) {
  const deviceTz = React.useMemo(() => deviceTimeZone(), []);
  const inSegment = eventsInSegment(events, segment, nowMs);
  const categories = categoriesIn(inSegment);
  // A choice that is no longer in this segment (switched segment, event ended) falls back to All.
  const chosen = category !== null && categories.includes(category) ? category : null;
  const shown = chosen === null ? inSegment : inSegment.filter((e) => e.category === chosen);
  const groups = groupByMonth(shown);
  return (
    <>
      <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="events" empty={events.length === 0} />
      {categories.length ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Filter by category" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s }}>
          {['All', ...categories].map((c) => {
            const on = (c === 'All' ? null : c) === chosen;
            return <Chip key={c} label={c} tone={on ? 'selected' : 'neutral'} icon={on ? 'checkmark' : undefined} onPress={() => onCategory(c === 'All' ? null : c)} />;
          })}
        </View>
      ) : null}
      {groups.map((g) => (
        <View key={g.key} style={{ gap: spacing.s }}>
          <Text v="headline" accessibilityRole="header">{g.label}</Text>
          <Card>
            {g.events.map((e, i) => (
              <ListRow
                key={e.id}
                stack
                bold
                lines={3}
                last={i === g.events.length - 1}
                leading={<DateBlock start={e.start} />}
                meta={formatEventWhen(spanOf(e), { deviceTz })}
                title={e.title}
                subtitle={[e.location, e.summary].filter(Boolean).join('\n')}
                chevron
                onPress={() => onOpen(e.id)}
              />
            ))}
          </Card>
        </View>
      ))}
      {groups.length === 0 && freshness === 'fresh' ? (
        <Card>
          <Text v="headline">{segment === 0 ? 'No upcoming events' : 'No past events'}</Text>
        </Card>
      ) : null}
      {groups.length === 0 && freshness === 'checking' ? (
        <Card>
          <Text c="textSecondary">Loading events…</Text>
        </Card>
      ) : null}
    </>
  );
}
