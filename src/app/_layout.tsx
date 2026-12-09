import type { ErrorBoundaryProps } from 'expo-router';
import { Drawer } from 'expo-router/drawer';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AlertsProvider } from '../data/AlertsProvider';
import { AppModeProvider } from '../data/AppModeProvider';
import { BulletinsProvider } from '../data/BulletinsProvider';
import { CalendarProvider } from '../data/CalendarProvider';
import { MediaProvider } from '../data/MediaProvider';
import { MenuButtonsProvider } from '../data/MenuButtonsProvider';
import { AppPassportProvider } from '../data/PassportProvider';
import { NewsProvider } from '../data/NewsProvider';
import { isFirebaseConfigured } from '../data/firebase';
import { MenuDrawer } from '../menu/MenuDrawer';
import { spacing, ThemeProvider } from '../theme';
import { FontGate } from '../theme/FontGate';
import { Banner, Button, Screen, Text } from '../ui';

/** Expo Router shows this when a screen throws. It sits outside the providers, so it brings its own theme. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <ThemeProvider>
      <Screen large title="Something went wrong">
        <Text>Sorry, this screen hit a problem. Your saved details are safe.</Text>
        <Button filled label="Try again" onPress={() => void retry()} />
      </Screen>
    </ThemeProvider>
  );
}

/** A release build without its Firebase values can't load anything: say so, once, above every screen. */
function NotConfiguredNotice() {
  if (isFirebaseConfigured()) return null;
  return (
    <View style={{ padding: spacing.m }}>
      <Banner tone="danger" icon="cloud-offline" text="This version of the app isn't set up to connect yet, so nothing can load." />
    </View>
  );
}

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
                    <NotConfiguredNotice />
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
