import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppModeProvider } from '../data/AppModeProvider';
import { ThemeProvider, useTheme } from '../theme';
import { tabBarScreenOptions, tabOptions } from '../ui/tabBar';

function ThemedTabs() {
  const { colors } = useTheme();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Tabs screenOptions={tabBarScreenOptions(colors, bottom)}>
      <Tabs.Screen name="alerts" options={tabOptions('alerts', 'Alerts')} />
      <Tabs.Screen name="index" options={tabOptions('home', 'Home')} />
      <Tabs.Screen name="menu" options={tabOptions('menu', 'Menu')} />
      {/* dev-only screenshot page: reachable by URL (/dev), no tab button */}
      <Tabs.Screen name="dev" options={{ tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />
    </Tabs>
  );
}

export default function TabLayout() {
  return (
    <ThemeProvider>
      <AppModeProvider>
        <ThemedTabs />
      </AppModeProvider>
    </ThemeProvider>
  );
}
