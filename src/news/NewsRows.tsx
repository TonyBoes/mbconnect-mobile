import React from 'react';
import { View } from 'react-native';

import { isLinkOnly, type NewsCategory, type NewsItem } from '../domain/news';
import { Card, ListRow } from '../ui';
import { ExternalBadge } from './ExternalBadge';
import { formatNewsDate } from './format';
import { NewsImage } from './NewsImage';

/** Category tab: compact rows with a thumbnail. Above 1.3x text the thumbnail goes on its own line (ListRow stack). */
export function NewsRows({ items, categories, onOpen }: { items: NewsItem[]; categories: NewsCategory[]; onOpen: (item: NewsItem) => void }) {
  return (
    <Card>
      {items.map((item, i) => (
        <ListRow
          key={item.id}
          stack
          bold
          lines={3}
          last={i === items.length - 1}
          meta={formatNewsDate(item.publishAt)}
          title={item.title}
          leading={<NewsImage item={item} categories={categories} kind="thumb" />}
          trailing={isLinkOnly(item) ? <View><ExternalBadge type={item.linkType} /></View> : undefined}
          onPress={() => onOpen(item)}
        />
      ))}
    </Card>
  );
}
