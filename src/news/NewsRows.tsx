import React from 'react';
import { View } from 'react-native';

import { isLinkOnly, type NewsCategory, type NewsItem } from '../domain/news';
import { Card, ListRow } from '../ui';
import { ExternalBadge } from './ExternalBadge';
import { formatNewsDate } from './format';
import { NewsImage } from './NewsImage';
import { PDF_UNAVAILABLE_NOTE, storyAction } from './openStory';

/** Category tab: compact rows with a thumbnail. Above 1.3x text the thumbnail goes on its own line (ListRow stack). */
export function NewsRows({ items, categories, onOpen }: { items: NewsItem[]; categories: NewsCategory[]; onOpen: (item: NewsItem) => void }) {
  return (
    <Card>
      {items.map((item, i) => {
        const unavailable = storyAction(item).kind === 'unavailable';
        return (
          <ListRow
            key={item.id}
            stack
            bold
            lines={3}
            last={i === items.length - 1}
            meta={formatNewsDate(item.publishAt)}
            title={item.title}
            subtitle={unavailable ? PDF_UNAVAILABLE_NOTE : undefined}
            leading={<NewsImage item={item} categories={categories} kind="thumb" />}
            trailing={isLinkOnly(item) ? <View><ExternalBadge type={item.linkType} /></View> : undefined}
            disabled={unavailable}
            onPress={unavailable ? undefined : () => onOpen(item)}
          />
        );
      })}
    </Card>
  );
}
