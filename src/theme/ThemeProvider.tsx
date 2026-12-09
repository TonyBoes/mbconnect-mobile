import React, { createContext, useContext } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';

import { Colors, dark, light } from './tokens';

type Ctx = { colors: Colors; fontScale: number };
const ThemeCtx = createContext<Ctx>({ colors: light, fontScale: 1 });

// Colours follow the phone's light/dark setting; fontScale is the phone's real text size.
// `fontScale` overrides it (tests and the dev screenshot page only).
export function ThemeProvider({ children, colors, fontScale }: { children: React.ReactNode; colors?: Colors; fontScale?: number }) {
  const scheme = useColorScheme();
  const real = useWindowDimensions().fontScale;
  const value = { colors: colors ?? (scheme === 'dark' ? dark : light), fontScale: fontScale ?? real };
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
