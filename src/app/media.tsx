import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { useMedia } from '../data/MediaProvider';
import { mediaYears, searchMedia, visibleMedia, type Media } from '../domain/media';
import { MediaCard } from '../media/MediaCard';
import { hairline, inputText, minTouch, radii, spacing, useTheme } from '../theme';
import { Card, FreshnessNotice, Icon, Screen, Tabs, Text } from '../ui';

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { colors, fontScale } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, minHeight: minTouch, backgroundColor: colors.surface, borderWidth: hairline, borderColor: colors.controlBorder, borderRadius: radii.m, paddingHorizontal: spacing.m }}>
      <Icon name="search" size="m" c="textSecondary" />
      <TextInput
        accessibilityLabel="Search the archive"
        placeholder="Title, speaker or year"
        placeholderTextColor={colors.textSecondary}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        returnKeyType="search"
        style={{ flex: 1, minHeight: minTouch, color: colors.text, ...inputText(fontScale, 1.5) }}
      />
    </View>
  );
}

const renderCard = ({ item }: { item: Media }) => <MediaCard item={item} />;
const keyOfItem = (item: { id: string }) => item.id;

export default function MediaScreen() {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const { media, freshness, syncedAt } = useMedia();
  const all = useMemo(() => visibleMedia(media), [media]);
  const years = useMemo(() => mediaYears(all), [all]);
  // Tab 0 is search; tab i is years[i - 1]. The newest year is the default.
  const [tab, setTab] = useState(1);
  const [query, setQuery] = useState('');
  const searching = tab === 0;
  const year = years[Math.min(Math.max(tab, 1), years.length) - 1];
  const list = useMemo(() => (searching ? (query.trim() ? searchMedia(all, query) : []) : all.filter((x) => x.year === year)), [searching, query, all, year]);
  const nothingPosted = all.length === 0;
  // Only once we have checked: while checking or unavailable we don't know that nothing is posted.
  const footer = useMemo(
    () =>
    searching && !query.trim() ? (
      <Text c="textSecondary">Type a title, speaker or year to search the archive.</Text>
    ) : searching && list.length === 0 ? (
      <Card style={{ gap: spacing.s }}>
        <Text v="headline">{`No media found for "${query.trim()}".`}</Text>
        <Text c="textSecondary">Try a different title, speaker or year.</Text>
      </Card>
    ) : !searching && nothingPosted && freshness === 'fresh' ? (
      <Text v="headline">No media has been posted yet.</Text>
    ) : null,
    [searching, query, list.length, nothingPosted, freshness],
  );
  const tabItems = useMemo(() => ['Search', ...years.map(String)], [years]);
  const listProps = useMemo(() => ({ data: list, renderItem: renderCard, keyExtractor: keyOfItem, footer }), [list, footer]);
  return (
    <Screen
      title="Audio & Video Archive"
      onBack={back}
      headerExtra={<Tabs items={tabItems} active={searching ? 0 : years.length ? Math.min(tab, years.length) : -1} onChange={setTab} />}
      list={listProps}
    >
      <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="media" empty={nothingPosted} />
      {searching ? <SearchBox value={query} onChange={setQuery} /> : null}
    </Screen>
  );
}
