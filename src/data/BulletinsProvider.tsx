import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import type { Freshness } from '../domain/alerts';
import type { Bulletin } from '../domain/bulletins';
import { bindToAppState } from './appLifecycle';
import { contentCache } from './cache';
import { createBulletinsController, type BulletinsSource } from './bulletinsController';
import { firestoreBulletinsSource } from './bulletinsSource';
import type { ContentCache } from './contentCache';

type Controller = ReturnType<typeof createBulletinsController>;
const Context = createContext<Controller | null>(null);

/** Loads the bulletins once (cache first, fetch when stale) and re-checks on resume. */
export function BulletinsProvider({ children, source = firestoreBulletinsSource, cache = contentCache }: { children: React.ReactNode; source?: BulletinsSource; cache?: ContentCache }) {
  const [controller] = useState(() => createBulletinsController({ source, cache }));
  useEffect(() => {
    void controller.start();
    return bindToAppState(controller);
  }, [controller]);
  return <Context.Provider value={controller}>{children}</Context.Provider>;
}

export interface BulletinsView {
  bulletins: Bulletin[];
  freshness: Freshness;
  syncedAt: number | null;
}

export function useBulletins(): BulletinsView {
  const controller = useContext(Context);
  if (!controller) throw new Error('useBulletins needs a BulletinsProvider');
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return useMemo(() => ({ bulletins: state.bulletins, freshness: state.freshness, syncedAt: state.fetchedAt }), [state]);
}
