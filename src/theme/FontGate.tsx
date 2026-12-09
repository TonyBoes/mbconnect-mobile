import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';

import { fontFiles } from './fontFiles';

// Ignoring this failure is safe: the splash may already be hidden or never shown (fast refresh, web), and the
// gate below still renders the app either way.
void SplashScreen.preventAutoHideAsync().catch(() => {
  /* safe to ignore: see above */
});

// Holds the splash until Roboto is loaded. If loading fails the app starts anyway, in the system font.
export function FontGate({ children }: { children: React.ReactNode }) {
  const [loaded, error] = useFonts(fontFiles);
  const ready = loaded || error !== null;
  useEffect(() => {
    if (error) console.warn('Roboto failed to load; using the system font.', error);
  }, [error]);
  useEffect(() => {
    // Safe to ignore: hiding an already-hidden splash rejects, and there is nothing else to do about it.
    if (ready) void SplashScreen.hideAsync().catch(() => {
      /* safe to ignore: see above */
    });
  }, [ready]);
  return ready ? <>{children}</> : null;
}
