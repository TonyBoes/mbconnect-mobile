import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';
import { useDrawerStatus } from 'expo-router/drawer';
import { Text } from 'react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../app/_layout';
import TabsLayout from '../app/(tabs)/_layout';
import Placeholder from '../menu/Placeholder';


// The real cache and Firestore listener sit behind these; the layout test only checks tabs and drawer.
jest.mock('../data/cache', () => ({ contentCache: { get: async () => null, set: async () => {}, remove: async () => {} } }));
jest.mock('../data/kvStore', () => ({ kvStore: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
jest.mock('../data/alertsSource', () => ({ firestoreAlertsSource: { subscribe: () => () => {} } }));
jest.mock('../data/newsSource', () => ({ firestoreNewsSource: { listen: () => () => {}, listenCategories: () => () => {} } }));
jest.mock('../data/flagsSource', () => ({ firestoreFlagsSource: { subscribe: () => () => {} } }));

// Home stands in with a line that shows the drawer's state.
const DrawerState = () => <Text>{`drawer ${useDrawerStatus()}`}</Text>;

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': DrawerState,
  '(tabs)/alerts': () => null,
  '(tabs)/menu': () => null,
  '(tabs)/dev': () => null,
  news: () => <Placeholder title="News" />,
  calendar: () => null,
  media: () => null,
  baptisms: () => null,
  meeting: () => null,
};

describe('tab layout', () => {
  it('shows the Alerts, Home and Menu tabs', async () => {
    await renderRouter(routes);
    expect(await screen.findByText('Alerts')).toBeTruthy();
    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Menu' })).toBeTruthy();
  });

  it('pressing Menu opens the drawer and stays on the current tab', async () => {
    await renderRouter(routes);
    const menuTab = await screen.findByRole('button', { name: 'Menu' });
    expect(await screen.findByText('drawer closed')).toBeTruthy();
    await fireEvent.press(menuTab);
    expect(await screen.findByText('drawer open')).toBeTruthy();
    expect(screen).toHavePathname('/');
  });

  it('selecting a drawer item goes to its route', async () => {
    await renderRouter(routes);
    await fireEvent.press(await screen.findByRole('button', { name: 'Menu' }));
    await fireEvent.press(await screen.findByText('News'));
    expect(screen).toHavePathname('/news');
  });
});

describe('tab layout in production', () => {
  it('registers exactly Alerts, Home and Menu when not a dev build', async () => {
    const g = globalThis as { __DEV__?: boolean };
    const before = g.__DEV__;
    g.__DEV__ = false;
    try {
      await renderRouter(routes);
      await screen.findByText('Alerts');
      expect(screen.getByRole('button', { name: 'Home' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Menu' })).toBeTruthy();
      expect(screen.queryByText('dev')).toBeNull();
      expect(screen.queryByRole('button', { name: /dev/i })).toBeNull();
    } finally {
      g.__DEV__ = before;
    }
  });
});
