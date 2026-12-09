import React from 'react';
import { Pressable, View } from 'react-native';

import { isLinkOnly, type NewsCategory, type NewsItem } from '../domain/news';
import { ExternalBadge } from '../news/ExternalBadge';
import { formatNewsDate } from '../news/format';
import { NewsCard } from '../news/NewsCard';
import { NewsImage } from '../news/NewsImage';
import { PDF_UNAVAILABLE_NOTE, storyAction } from '../news/openStory';
import { spacing } from '../theme';
import { Button, Card, Text } from '../ui';

function SmallNewsCard({ item, categories, onPress }: { item: NewsItem; categories: NewsCategory[]; onPress: () => void }) {
  const unavailable = storyAction(item).kind === 'unavailable';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={unavailable ? { disabled: true } : undefined}
      disabled={unavailable}
      onPress={onPress}
      style={{ flex: 1, opacity: unavailable ? 0.6 : 1 }}
    >
      <Card flush style={{ flex: 1 }}>
        <NewsImage item={item} categories={categories} />
        <View style={{ padding: spacing.m, gap: spacing.s }}>
          <Text v="caption" c="textSecondary">{formatNewsDate(item.publishAt)}</Text>
          <Text v="subhead" style={{ fontWeight: '500' }} clamp={4}>{item.title}</Text>
          {isLinkOnly(item) ? <ExternalBadge type={item.linkType} /> : null}
          {unavailable ? <Text v="footnote" c="textSecondary">{PDF_UNAVAILABLE_NOTE}</Text> : null}
        </View>
      </Card>
    </Pressable>
  );
}

/** The newest story as a full card, the next two side by side, then the button to all news. Nothing at all without news. */
export function LatestNews({ items, categories, onOpen, onAll }: { items: NewsItem[]; categories: NewsCategory[]; onOpen: (item: NewsItem) => void; onAll: () => void }) {
  if (items.length === 0) return null;
  const [lead, ...rest] = items;
  const small = rest.slice(0, 2);
  return (
    <>
      <NewsCard lead item={lead} categories={categories} onPress={() => onOpen(lead)} />
      {small.length > 0 ? (
        <View style={{ flexDirection: 'row', gap: spacing.m }}>
          {small.map((item) => (
            <SmallNewsCard key={item.id} item={item} categories={categories} onPress={() => onOpen(item)} />
          ))}
          {small.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ) : null}
      <Button label="All News" onPress={onAll} />
    </>
  );
}
