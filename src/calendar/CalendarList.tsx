import React from 'react';
import { View } from 'react-native';

import type { Freshness } from '../domain/alerts';
import { splitCalendarEvents, type CalendarEvent } from '../domain/calendar';
import { deviceTimeZone, eventDateBlock, formatEventWhen, groupByMonth, spanOf } from '../domain/calendarFormat';
import { radii, spacing, useTheme } from '../theme';
import { Card, Chip, FreshnessNotice, ListRow, Screen, Tabs, Text } from '../ui';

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

type Row = { kind: 'month'; key: string; label: string; first: boolean } | { kind: 'event'; key: string; event: CalendarEvent; first: boolean; last: boolean };

/** One flat row per month header and per event, so the list can render only the rows near the screen. */
function rowsOf(groups: ReturnType<typeof groupByMonth<CalendarEvent>>): Row[] {
  return groups.flatMap((g, gi): Row[] => [
    { kind: 'month', key: `m-${g.key}`, label: g.label, first: gi === 0 },
    ...g.events.map((event, i): Row => ({ kind: 'event', key: event.id, event, first: i === 0, last: i === g.events.length - 1 })),
  ]);
}

// Each event row draws its slice of the month's card (Card `slice`), so the rows still read as one card.
const EventRow = React.memo(function EventRow({ event, first, last, deviceTz, onOpen }: { event: CalendarEvent; first: boolean; last: boolean; deviceTz: string; onOpen: (id: string) => void }) {
  return (
    <Card slice={{ first, last }}>
      <ListRow
        stack
        bold
        lines={3}
        last={last}
        leading={<DateBlock start={event.start} />}
        meta={formatEventWhen(spanOf(event), { deviceTz })}
        title={event.title}
        subtitle={[event.location, event.summary].filter(Boolean).join('\n')}
        chevron
        onPress={() => onOpen(event.id)}
      />
    </Card>
  );
});

const keyOfRow = (r: Row) => r.key;

// Each event row draws its slice of the month's card (border, rounded ends, padding), so the rows still read as one card.
export function CalendarFeed({
  onBack,
  onSegment,
  events,
  segment,
  category,
  onCategory,
  freshness,
  syncedAt,
  nowMs,
  onOpen,
}: {
  onBack: () => void;
  onSegment: (i: Segment) => void;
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
  const inSegment = React.useMemo(() => eventsInSegment(events, segment, nowMs), [events, segment, nowMs]);
  const categories = React.useMemo(() => categoriesIn(inSegment), [inSegment]);
  // A choice that is no longer in this segment (switched segment, event ended) falls back to All.
  const chosen = category !== null && categories.includes(category) ? category : null;
  const shown = React.useMemo(() => (chosen === null ? inSegment : inSegment.filter((e) => e.category === chosen)), [inSegment, chosen]);
  const groups = React.useMemo(() => groupByMonth(shown), [shown]);
  const rows = React.useMemo(() => rowsOf(groups), [groups]);
  const renderItem = React.useCallback(
    ({ item }: { item: Row }) =>
      item.kind === 'month' ? (
        <Text v="headline" accessibilityRole="header" style={{ marginTop: item.first ? 0 : spacing.l, marginBottom: spacing.s }}>
          {item.label}
        </Text>
      ) : (
        <EventRow event={item.event} first={item.first} last={item.last} deviceTz={deviceTz} onOpen={onOpen} />
      ),
    [deviceTz, onOpen],
  );
  const empty = React.useMemo(
    () =>
      groups.length === 0 && freshness === 'fresh' ? (
      <Card>
        <Text v="headline">{segment === 0 ? 'No upcoming events' : 'No past events'}</Text>
      </Card>
    ) : groups.length === 0 && freshness === 'checking' ? (
      <Card>
        <Text c="textSecondary">Loading events…</Text>
      </Card>
    ) : null,
    [groups.length, freshness, segment],
  );
  const list = React.useMemo(() => ({ data: rows, renderItem, keyExtractor: keyOfRow, footer: empty, itemGap: 0 }), [rows, renderItem, empty]);
  return (
    <Screen title="Calendar" onBack={onBack} headerExtra={<CalendarTabBar active={segment} onChange={onSegment} />} list={list}>
      <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="events" empty={events.length === 0} />
      {categories.length ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Filter by category" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s }}>
          {['All', ...categories].map((c) => {
            const on = (c === 'All' ? null : c) === chosen;
            return <Chip key={c} label={c} tone={on ? 'selected' : 'neutral'} icon={on ? 'checkmark' : undefined} onPress={() => onCategory(c === 'All' ? null : c)} />;
          })}
        </View>
      ) : null}
    </Screen>
  );
}
