import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';

import { useCategoryNews, useNews } from '../../data/NewsProvider';
import { NewsDetail, NewsNotFound } from '../../news/NewsDetail';
import { Screen } from '../../ui';

export default function NewsDetailScreen() {
  const { id, category } = useLocalSearchParams<{ id: string; category?: string }>();
  const router = useRouter();
  const news = useNews();
  const inMain = news.items.find((n) => n.id === id);
  // A story older than the main list's newest 30 is found through the category tab it was opened from.
  const fromCategory = useCategoryNews(inMain || !category ? null : category);
  const item = inMain ?? fromCategory.items.find((n) => n.id === id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/news'));
  return (
    <Screen title="News" onBack={back}>
      {item ? (
        <NewsDetail item={item} categories={news.categories} />
      ) : (
        <NewsNotFound freshness={category && !fromCategory.loaded ? 'checking' : news.freshness} syncedAt={news.syncedAt} onBack={() => router.replace('/news')} />
      )}
    </Screen>
  );
}
