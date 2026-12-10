import React from 'react';
import { View } from 'react-native';

import type { Freshness } from '../domain/alerts';
import { categoryLabel, type NewsCategory, type NewsItem } from '../domain/news';
import { spacing } from '../theme';
import { Card, Chip, FreshnessNotice, LinkButton, Text } from '../ui';
import { formatNewsDate } from './format';
import { NewsBody } from './NewsBody';
import { NewsImage } from './NewsImage';
import { usePdfOpener } from '../documents/usePdfOpener';
import { openSafeUrl } from '../html/openUrl';
import { isSafeUrl } from '../html/parseHtml';

/** One story: image, title, category and date, the body, and its link button. */
export function NewsDetail({ item, categories }: { item: NewsItem; categories: NewsCategory[] }) {
  const label = categoryLabel(item, categories);
  return (
    <Card flush>
      <NewsImage item={item} categories={categories} describe />
      <View style={{ padding: spacing.l, gap: spacing.m }}>
        <Text v="title" accessibilityRole="header">{item.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s, flexWrap: 'wrap' }}>
          {label ? <Chip label={label} /> : null}
          <Text v="footnote" c="textSecondary">{formatNewsDate(item.publishAt)}</Text>
        </View>
        <NewsBody source={item.body} />
        {item.link ? <StoryLink item={item} /> : null}
      </View>
    </Card>
  );
}

function StoryLink({ item }: { item: NewsItem }) {
  const pdf = usePdfOpener();
  if (item.linkType === 'pdf') {
    return (
      <View style={{ gap: spacing.s }}>
        <LinkButton label={item.linkLabel || 'Open PDF'} icon="document-text-outline" disabled={pdf.busy} onPress={() => void pdf.open({ url: item.link! })} />
        {pdf.status}
      </View>
    );
  }
  // Only links the body format would also open: https, mailto, tel.
  if (!isSafeUrl(item.link!)) return null;
  return <LinkButton label={item.linkLabel || 'Read more'} icon="open-outline" onPress={() => void openSafeUrl(item.link)} />;
}

/** The story is not in the feed: expired, never existed, or the first answer has not arrived yet. */
export function NewsNotFound({ freshness, syncedAt, onBack }: { freshness: Freshness; syncedAt: number | null; onBack: () => void }) {
  return (
    <>
      <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="news" />
      {freshness !== 'checking' ? (
        <Card style={{ gap: spacing.m }}>
          <Text v="headline" accessibilityRole="header">This story is not available</Text>
          <Text>It may have expired or been removed.</Text>
          <LinkButton label="Back to News" icon="open-outline" onPress={onBack} />
        </Card>
      ) : null}
    </>
  );
}
