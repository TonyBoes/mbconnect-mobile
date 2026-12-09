import React, { createContext, useContext } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';

import { Colors, dark, light } from './tokens';

type Ctx = { colors: Colors; fontScale: number };
const ThemeCtx = createContext<Ctx>({ colors: light, fontScale: 1 });

// Colours follow the phone's light/dark setting; fontScale is the phone's real text size.
// `fontScale` overrides it (tests and the dev screenshot page only).
// Development screenshots on web: `?fs=2` pretends the phone's text size is 200%. Never active in a release build.
function devFontScale(): number | undefined {
  if (!__DEV__) return undefined;
  const fs = Number(new URLSearchParams(globalThis.location?.search ?? '').get('fs'));
  return fs > 0 ? fs : undefined;
}

export function ThemeProvider({ children, colors, fontScale }: { children: React.ReactNode; colors?: Colors; fontScale?: number }) {
  const scheme = useColorScheme();
  const real = useWindowDimensions().fontScale;
  const value = { colors: colors ?? (scheme === 'dark' ? dark : light), fontScale: fontScale ?? devFontScale() ?? real };
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
