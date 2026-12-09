import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UpdatePrompt } from '../../app-update/UpdatePrompt';
import { useAlerts } from '../../data/AlertsProvider';
import { useAppMode } from '../../data/AppModeProvider';
import { useTheme } from '../../theme';
import { tabBarScreenOptions, tabOptions } from '../../ui/tabBar';

export default function TabsLayout() {
  const { ready, flags } = useAppMode();
  const { colors, fontScale } = useTheme();
  const { unread } = useAlerts();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <>
      {ready && <UpdatePrompt flags={flags} />}
      <Tabs screenOptions={tabBarScreenOptions(colors, bottom, fontScale)}>
        <Tabs.Screen name="alerts" options={tabOptions('alerts', 'Alerts', unread)} />
        <Tabs.Screen name="index" options={tabOptions('home', 'Home')} />
        <Tabs.Screen
          name="menu"
          options={tabOptions('menu', 'Menu')}
          listeners={({ navigation }) => ({
            // The Menu tab is a button, not a screen: open the drawer and stay where we are.
            tabPress: (e) => {
              e.preventDefault();
              navigation.dispatch({ type: 'OPEN_DRAWER' });
            },
          })}
        />
        {/* Dev-only screenshot page, reachable by URL (/dev) with no tab button. Expo Router adds every file in the folder as a
            tab unless told otherwise, so outside dev builds it is registered with no href: no tab and no route. */}
        <Tabs.Screen name="dev" options={__DEV__ ? { tabBarButton: () => null, tabBarItemStyle: { display: 'none' } } : { href: null }} />
      </Tabs>
    </>
  );
}
