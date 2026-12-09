import { useRouter } from 'expo-router';
import React from 'react';

import { UnreadAlertsBanner } from '../alerts/UnreadAlertsBanner';
import { useAppMode } from '../data/AppModeProvider';
import { useNews } from '../data/NewsProvider';
import { usePdfOpener } from '../documents/usePdfOpener';
import { openStory } from '../news/openStory';
import { ResourcesCard, SocialCard } from './ContactCards';
import { HomeTiles } from './HomeTiles';
import { FreshnessNotice } from '../ui';
import { LatestNews } from './LatestNews';

/** Year-round Home (round-2 Y1): no title; the Screen around it scrolls. */
export function YearRoundHome() {
  const router = useRouter();
  const news = useNews();
  const { flags } = useAppMode();
  const pdf = usePdfOpener();
  const top = news.items.slice(0, 3);
  return (
    <>
      <UnreadAlertsBanner />
      <FreshnessNotice state={news.freshness} syncedAt={news.syncedAt} noun="news" empty={top.length === 0} />
      {pdf.status}
      <LatestNews
        items={top}
        categories={news.categories}
        onOpen={(item) => openStory(item, (id) => router.push(`/news/${encodeURIComponent(id)}`), (url) => void pdf.open({ url }))}
        onAll={() => router.push('/news')}
      />
      <HomeTiles flags={flags} />
      <SocialCard />
      <ResourcesCard />
    </>
  );
}
