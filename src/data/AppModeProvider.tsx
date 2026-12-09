import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { contentCache } from './cache';
import type { ContentCache } from './contentCache';
import { firestoreFlagsSource } from './flagsSource';
import { createModeController, type FlagsSource, type ModeState } from './modeController';

type Controller = ReturnType<typeof createModeController>;
const ModeContext = createContext<Controller | null>(null);

/** Starts the mode controller once, and pauses its listener whenever the app is not in the foreground. */
export function AppModeProvider({
  children,
  cache = contentCache,
  source = firestoreFlagsSource,
}: {
  children: React.ReactNode;
  cache?: ContentCache;
  source?: FlagsSource;
}) {
  const [controller] = useState(() => createModeController({ cache, source }));

  useEffect(() => {
    void controller.start();
    const sub = AppState.addEventListener('change', (s) => (s === 'active' ? controller.resume() : controller.pause()));
    return () => {
      sub.remove();
      controller.pause();
    };
  }, [controller]);

  return <ModeContext.Provider value={controller}>{children}</ModeContext.Provider>;
}

export function useAppMode(): ModeState {
  const controller = useContext(ModeContext);
  if (!controller) throw new Error('useAppMode needs an AppModeProvider');
  return useSyncExternalStore(controller.subscribe, controller.getState);
}
