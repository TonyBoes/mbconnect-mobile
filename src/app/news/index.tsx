import { useRouter } from 'expo-router';
import React from 'react';

import { useCategoryNews, useNews } from '../../data/NewsProvider';
import { NewsFeed, NewsTabBar, newsTabs, type TabFeed } from '../../news/NewsList';
import { Screen } from '../../ui';

export default function NewsScreen() {
  const router = useRouter();
  const news = useNews();
  const [tab, setTab] = React.useState(0);
  const { cats } = newsTabs(news.categories);
  // A tab that is no longer offered (category deactivated) falls back to Current.
  const category = tab > 0 ? (cats[tab - 1] ?? null) : null;
  const inCategory = useCategoryNews(category?.id ?? null);

  const feed: TabFeed =
    category === null
      ? { items: news.items, freshness: news.freshness, syncedAt: news.syncedAt, loaded: news.freshness !== 'checking' }
      : {
          items: inCategory.items,
          // Saved answers get the stale notice; an empty saved answer defers to the main feed's verdict.
          freshness: !inCategory.fromCache ? 'fresh' : inCategory.items.length > 0 ? 'stale' : news.freshness === 'fresh' ? 'checking' : news.freshness,
          syncedAt: news.syncedAt,
          loaded: inCategory.loaded,
        };
  const goToDetail = (id: string) => router.push(`/news/${encodeURIComponent(id)}${category ? `?category=${encodeURIComponent(category.id)}` : ''}`);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen title="News" onBack={back} headerExtra={<NewsTabBar categories={news.categories} active={category ? tab : 0} onChange={setTab} />}>
      <NewsFeed feed={feed} categories={news.categories} category={category} onDetail={goToDetail} />
    </Screen>
  );
}
