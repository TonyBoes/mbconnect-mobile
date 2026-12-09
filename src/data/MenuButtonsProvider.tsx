import React, { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { homeMenuButtons, type MenuButton } from '../domain/menuButtons';
import { bindToAppState } from './appLifecycle';
import { contentCache } from './cache';
import type { ContentCache } from './contentCache';
import { createMenuButtonsController, type MenuButtonsSource } from './menuButtonsController';
import { firestoreMenuButtonsSource } from './menuButtonsSource';

type Controller = ReturnType<typeof createMenuButtonsController>;
const Context = createContext<Controller | null>(null);

/** Loads the menu buttons once (cache first, fetch when stale) and re-checks on resume. */
export function MenuButtonsProvider({ children, source = firestoreMenuButtonsSource, cache = contentCache }: { children: React.ReactNode; source?: MenuButtonsSource; cache?: ContentCache }) {
  const [controller] = useState(() => createMenuButtonsController({ source, cache }));
  useEffect(() => {
    void controller.start();
    return bindToAppState(controller);
  }, [controller]);
  return <Context.Provider value={controller}>{children}</Context.Provider>;
}

/** The active admin buttons, sorted for Home. */
export function useMenuButtons(): MenuButton[] {
  const controller = useContext(Context);
  if (!controller) throw new Error('useMenuButtons needs a MenuButtonsProvider');
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return useMemo(() => homeMenuButtons(state.buttons), [state]);
}
