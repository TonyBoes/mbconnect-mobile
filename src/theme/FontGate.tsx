import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';

import { fontFiles } from './fontFiles';

void SplashScreen.preventAutoHideAsync().catch(() => {});

// Holds the splash until Roboto is loaded. If loading fails the app starts anyway, in the system font.
export function FontGate({ children }: { children: React.ReactNode }) {
  const [loaded, error] = useFonts(fontFiles);
  const ready = loaded || error !== null;
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  return ready ? <>{children}</> : null;
}
