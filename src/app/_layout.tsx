import { Drawer } from 'expo-router/drawer';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AlertsProvider } from '../data/AlertsProvider';
import { AppModeProvider } from '../data/AppModeProvider';
import { MenuButtonsProvider } from '../data/MenuButtonsProvider';
import { NewsProvider } from '../data/NewsProvider';
import { MenuDrawer } from '../menu/MenuDrawer';
import { ThemeProvider } from '../theme';

// Drawer outside, tabs inside: the Menu tab opens the drawer from the right. Its items are routes beside (tabs).
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AppModeProvider>
          <AlertsProvider>
            <NewsProvider>
              <MenuButtonsProvider>
                <Drawer
                  drawerContent={(props) => <MenuDrawer {...props} />}
                  screenOptions={{ headerShown: false, drawerPosition: 'right', drawerType: 'front' }}
                >
                  <Drawer.Screen name="(tabs)" />
                  <Drawer.Screen name="news" />
                  <Drawer.Screen name="calendar" />
                  <Drawer.Screen name="media" />
                  <Drawer.Screen name="baptisms" />
                  <Drawer.Screen name="meeting" />
                </Drawer>
              </MenuButtonsProvider>
            </NewsProvider>
          </AlertsProvider>
        </AppModeProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
