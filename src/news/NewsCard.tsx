import React from 'react';
import { Pressable, View } from 'react-native';

import { categoryLabel, isLinkOnly, type NewsCategory, type NewsItem } from '../domain/news';
import { spacing } from '../theme';
import { Card, Chip, Icon, Text } from '../ui';
import { ExternalBadge } from './ExternalBadge';
import { formatNewsDate } from './format';
import { NewsImage } from './NewsImage';
import { PDF_UNAVAILABLE_NOTE, storyAction } from './openStory';

/** Current tab: a full image card. A link-only story carries its badge; a PDF-only one is shown disabled with a note. */
export function NewsCard({ item, categories, onPress, lead }: { item: NewsItem; categories: NewsCategory[]; onPress: () => void; /** The Home lead story: a larger title. */ lead?: boolean }) {
  const label = categoryLabel(item, categories);
  const linkOnly = isLinkOnly(item);
  const unavailable = storyAction(item).kind === 'unavailable';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={unavailable ? { disabled: true } : undefined}
      disabled={unavailable}
      onPress={onPress}
      style={unavailable ? { opacity: 0.6 } : undefined}
    >
      <Card flush>
        <NewsImage item={item} categories={categories} />
        <View style={{ padding: spacing.l, gap: spacing.s }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, flexWrap: 'wrap' }}>
            {item.pinned ? <Icon name="pin" size="s" c="textSecondary" /> : null}
            {label ? <Chip label={label} /> : null}
            <Text v="footnote" c="textSecondary">{item.pinned ? 'Pinned · ' : ''}{formatNewsDate(item.publishAt)}</Text>
            {linkOnly ? <ExternalBadge type={item.linkType} /> : null}
          </View>
          <Text v={lead ? 'title' : 'headline'} clamp={3}>{item.title}</Text>
          <Text v="subhead" c="textSecondary" numberOfLines={2}>{item.summary}</Text>
          {unavailable ? <Text v="footnote" c="textSecondary">{PDF_UNAVAILABLE_NOTE}</Text> : null}
        </View>
      </Card>
    </Pressable>
  );
}
