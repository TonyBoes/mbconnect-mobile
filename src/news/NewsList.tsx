import React from 'react';

import type { Freshness } from '../domain/alerts';
import { activeNewsCategories, type NewsCategory, type NewsItem } from '../domain/news';
import { Card, FreshnessNotice, Tabs, Text } from '../ui';
import { NewsCard } from './NewsCard';
import { NewsRows } from './NewsRows';
import { usePdfOpener } from '../documents/usePdfOpener';
import { openStory } from './openStory';

export interface TabFeed {
  items: NewsItem[];
  freshness: Freshness;
  syncedAt: number | null;
  /** False until the tab has an answer worth showing, so "nothing here" never flashes. */
  loaded: boolean;
}

/** Tab strip names: "Current", then the active categories. Only offered with a choice to make (two or more). */
export function newsTabs(categories: NewsCategory[]): { names: string[]; cats: NewsCategory[] } {
  const cats = activeNewsCategories(categories);
  return cats.length > 1 ? { names: ['Current', ...cats.map((c) => c.name)], cats } : { names: [], cats: [] };
}

/** Current tab = full cards; a category tab = compact rows. The tab bar is drawn by the screen's header. */
export function NewsTabBar({ categories, active, onChange }: { categories: NewsCategory[]; active: number; onChange: (i: number) => void }) {
  const { names } = newsTabs(categories);
  return names.length ? <Tabs items={names} active={active} onChange={onChange} /> : null;
}

export function NewsFeed({
  feed,
  categories,
  category,
  onDetail,
}: {
  feed: TabFeed;
  categories: NewsCategory[];
  /** The category tab being shown, or null for Current. */
  category: NewsCategory | null;
  onDetail: (id: string) => void;
}) {
  const { items, freshness, syncedAt, loaded } = feed;
  const empty = items.length === 0;
  const pdf = usePdfOpener();
  const open = (item: NewsItem) => openStory(item, onDetail, (url) => void pdf.open({ url }));
  return (
    <>
      <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="news" empty={empty} />
      {pdf.status}
      {category === null
        ? items.map((item) => <NewsCard key={item.id} item={item} categories={categories} onPress={() => open(item)} />)
        : !empty && <NewsRows items={items} categories={categories} onOpen={open} />}
      {empty && !loaded ? (
        <Card>
          <Text c="textSecondary">Loading news…</Text>
        </Card>
      ) : null}
      {empty && loaded && freshness === 'fresh' ? (
        <Card>
          <Text v="headline">{category === null ? 'No news yet.' : 'No news in this category yet.'}</Text>
        </Card>
      ) : null}
    </>
  );
}
