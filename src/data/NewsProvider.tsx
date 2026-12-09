import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { freshnessOf, type Freshness } from '../domain/alerts';
import type { NewsCategory, NewsItem } from '../domain/news';
import { bindToAppState } from './appLifecycle';
import { contentCache } from './cache';
import type { ContentCache } from './contentCache';
import { createNewsController, type CategorySnapshot, type NewsSource } from './newsController';
import { firestoreNewsSource } from './newsSource';

type Controller = ReturnType<typeof createNewsController>;
const NewsContext = createContext<Controller | null>(null);

/** Starts the news controller once; its listeners close whenever the app is not in the foreground. */
export function NewsProvider({ children, source = firestoreNewsSource, cache = contentCache }: { children: React.ReactNode; source?: NewsSource; cache?: ContentCache }) {
  const [controller] = useState(() => createNewsController({ source, cache }));
  useEffect(() => {
    void controller.start();
    const release = bindToAppState(controller);
    return () => {
      release();
      controller.stop();
    };
  }, [controller]);
  return <NewsContext.Provider value={controller}>{children}</NewsContext.Provider>;
}

function useController(): Controller {
  const controller = useContext(NewsContext);
  if (!controller) throw new Error('news hooks need a NewsProvider');
  return controller;
}

export interface NewsView {
  /** Current news: pinned first, then newest; expired stories left out (when merged, which happens at least hourly). */
  items: NewsItem[];
  categories: NewsCategory[];
  freshness: Freshness;
  syncedAt: number | null;
}

/** The news every screen shares (News, and the year-round Home). */
export function useNews(): NewsView {
  const controller = useController();
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return useMemo(() => {
    const items = state.items;
    const result = freshnessOf(state.sync, items.length > 0);
    return {
      items,
      categories: state.categories,
      freshness: result === 'unavailable' && !state.graceElapsed ? 'checking' : result,
      syncedAt: state.sync.lastSyncedAt,
    };
  }, [state]);
}

/** One category's news. Its listener runs only while `id` is set and the component is mounted. */
export function useCategoryNews(id: string | null): { items: NewsItem[]; loaded: boolean; fromCache: boolean } {
  const controller = useController();
  const [result, setResult] = useState<{ id: string; snap: CategorySnapshot } | null>(null);
  useEffect(() => {
    if (id === null) return;
    return controller.watchCategory(id, (snap) => setResult({ id, snap }));
  }, [controller, id]);
  const mine = result && result.id === id ? result.snap : null;
  // A cached empty answer is not an answer yet, so "No news in this category yet" never flashes.
  return { items: mine?.items ?? [], loaded: !!mine && (mine.items.length > 0 || !mine.fromCache), fromCache: mine?.fromCache ?? true };
}
