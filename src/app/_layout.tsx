import { Drawer } from 'expo-router/drawer';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AlertsProvider } from '../data/AlertsProvider';
import { AppModeProvider } from '../data/AppModeProvider';
import { BulletinsProvider } from '../data/BulletinsProvider';
import { CalendarProvider } from '../data/CalendarProvider';
import { MediaProvider } from '../data/MediaProvider';
import { MenuButtonsProvider } from '../data/MenuButtonsProvider';
import { AppPassportProvider } from '../data/PassportProvider';
import { NewsProvider } from '../data/NewsProvider';
import { MenuDrawer } from '../menu/MenuDrawer';
import { ThemeProvider } from '../theme';
import { FontGate } from '../theme/FontGate';

// Drawer outside, tabs inside: the Menu tab opens the drawer from the right. Its items are routes beside (tabs).
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <FontGate>
      <ThemeProvider>
        <AppModeProvider>
          <AlertsProvider>
            <NewsProvider>
              <CalendarProvider>
                <MenuButtonsProvider>
                  <BulletinsProvider>
                    <MediaProvider>
                    <AppPassportProvider>
                    <Drawer
                      drawerContent={(props) => <MenuDrawer {...props} />}
                      screenOptions={{ headerShown: false, drawerPosition: 'right', drawerType: 'front' }}
                    >
                      <Drawer.Screen name="(tabs)" />
                      <Drawer.Screen name="news" />
                      <Drawer.Screen name="calendar" />
                      <Drawer.Screen name="media" />
                      <Drawer.Screen name="player" options={{ swipeEnabled: false }} />
                      <Drawer.Screen name="baptisms" />
                      <Drawer.Screen name="passport" />
                      <Drawer.Screen name="meeting" />
                      <Drawer.Screen name="schedule" />
                      <Drawer.Screen name="documents" />
                      <Drawer.Screen name="maps" />
                      <Drawer.Screen name="events" />
                      <Drawer.Screen name="speakers" />
                      <Drawer.Screen name="sponsors" />
                    </Drawer>
                    </AppPassportProvider>
                  </MediaProvider>
                  </BulletinsProvider>
                </MenuButtonsProvider>
              </CalendarProvider>
            </NewsProvider>
          </AlertsProvider>
        </AppModeProvider>
      </ThemeProvider>
      </FontGate>
    </GestureHandlerRootView>
  );
}
