import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import type { Freshness } from '../domain/alerts';
import type { Media } from '../domain/media';
import { bindToAppState } from './appLifecycle';
import { contentCache } from './cache';
import { createMediaController, type MediaSource } from './mediaController';
import { firestoreMediaSource } from './mediaSource';
import type { ContentCache } from './contentCache';

type Controller = ReturnType<typeof createMediaController>;
const Context = createContext<Controller | null>(null);

/** Loads the media archive once (cache first, fetch when stale) and re-checks on resume. */
export function MediaProvider({ children, source = firestoreMediaSource, cache = contentCache }: { children: React.ReactNode; source?: MediaSource; cache?: ContentCache }) {
  const [controller] = useState(() => createMediaController({ source, cache }));
  useEffect(() => {
    void controller.start();
    return bindToAppState(controller);
  }, [controller]);
  return <Context.Provider value={controller}>{children}</Context.Provider>;
}

export interface MediaView {
  media: Media[];
  freshness: Freshness;
  syncedAt: number | null;
}

export function useMedia(): MediaView {
  const controller = useContext(Context);
  if (!controller) throw new Error('useMedia needs a MediaProvider');
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return useMemo(() => ({ media: state.media, freshness: state.freshness, syncedAt: state.fetchedAt }), [state]);
}
