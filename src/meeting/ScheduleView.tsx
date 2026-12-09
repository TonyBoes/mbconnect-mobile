import React from 'react';
import { TextInput, View } from 'react-native';

import { scheduleData } from '../data/schedule';
import { AM_SESSIONS, PC_SESSIONS, searchSchedule, sessionDate, sessionRows, sessionTitle, type ScheduleItem } from '../domain/schedule';
import { hairline, minTouch, radii, spacing, type, useTheme } from '../theme';
import { Banner, Card, Chip, Icon, ListRow, Text } from '../ui';

// Provisional program date, from the bundled 2026 program.
export const PROGRAM_DATE = 'October 21, 2026';

export const hasPastorsConference = scheduleData.some((i) => i.event === 'pc');
export const SCHEDULE_SEGMENTS = hasPastorsConference ? ['Search', 'Annual Meeting', "Pastors' Conf."] : ['Search', 'Annual Meeting'];

function Row({ item, last }: { item: ScheduleItem; last: boolean }) {
  return (
    <ListRow
      stack
      bold={item.highlight}
      last={last}
      leading={<Icon name={item.icon} size="m" c="primary" />}
      title={item.title}
      subtitle={item.detail || undefined}
      trailing={item.time ? <Text v="footnote" c="textSecondary">{item.time}</Text> : undefined}
    />
  );
}

function Session({ title, label, items }: { title: string; label: string; items: ScheduleItem[] }) {
  return (
    <View style={{ gap: spacing.s }}>
      <View>
        <Text v="headline" accessibilityRole="header">{title}</Text>
        <Text v="footnote" c="textSecondary">{label}</Text>
      </View>
      <Card>
        {items.map((it, i) => (
          <Row key={`${it.title}-${i}`} item={it} last={i === items.length - 1} />
        ))}
      </Card>
    </View>
  );
}

function ProgramSessions({ event }: { event: 'am' | 'pc' }) {
  const list = event === 'am' ? AM_SESSIONS : PC_SESSIONS;
  const label = event === 'am' ? 'MBC Annual Meeting' : "Pastors' Conference";
  return (
    <>
      {event === 'am' ? <Banner tone="success" icon="checkmark-circle" text={`Provisional Program, dated ${PROGRAM_DATE}. Messengers vote on it at the start of the annual meeting.`} /> : null}
      {list.map((s) => (
        <Session key={s.session} title={s.title} label={`${s.date}, 2026 ${label}`} items={sessionRows(scheduleData, event, s.session)} />
      ))}
    </>
  );
}

function SearchView() {
  const { colors, fontScale } = useTheme();
  const [query, setQuery] = React.useState('');
  const results = searchSchedule(scheduleData, query.trim());
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, minHeight: minTouch, backgroundColor: colors.surface, borderWidth: hairline, borderColor: colors.border, borderRadius: radii.m, paddingHorizontal: spacing.m }}>
        <Icon name="search" size="m" c="textSecondary" />
        <TextInput
          accessibilityLabel="Search the schedule"
          placeholder="Search titles and names"
          placeholderTextColor={colors.textSecondary}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          style={{ flex: 1, minHeight: minTouch, color: colors.text, fontSize: type.body.fontSize * Math.min(fontScale, 1.5) }}
        />
      </View>
      {results.map((it, i) => (
        <Card key={`${it.event}-${it.session}-${it.title}-${i}`} style={{ gap: spacing.s }}>
          <Text v="headline">{it.title}</Text>
          <Text v="footnote" c="textSecondary">{[`${sessionDate(it)}${it.time ? `, ${it.time}` : ''}`, it.detail].filter(Boolean).join(' · ')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s, rowGap: spacing.xs }}>
            <Chip label={sessionTitle(it)} tone="neutral" icon="time-outline" />
            <Chip label={it.event === 'pc' ? "Pastors' Conference" : 'Annual Meeting'} tone={it.event === 'pc' ? 'success' : 'selected'} icon={it.event === 'pc' ? 'people' : 'business'} />
          </View>
        </Card>
      ))}
      {query.trim() && results.length === 0 ? (
        <Card>
          <Text v="headline">No matches</Text>
          <Text c="textSecondary">{"Try part of a title or a speaker's name."}</Text>
        </Card>
      ) : null}
      {!query.trim() ? <Text c="textSecondary">{"Search every session of the Annual Meeting and the Pastors' Conference."}</Text> : null}
    </>
  );
}

/** Segment 0 = search, 1 = Annual Meeting, 2 = Pastors' Conference. */
export function ScheduleView({ segment }: { segment: number }) {
  if (segment === 0) return <SearchView />;
  return <ProgramSessions event={segment === 2 ? 'pc' : 'am'} />;
}
